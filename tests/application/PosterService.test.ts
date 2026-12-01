import { beforeEach, describe, expect, it, vi } from "vitest";

import { NotAuthenticatedError } from "@application/errors/NotAuthenticatedError";
import { CampaignService } from "@application/services/CampaignService";
import { PosterDesignService } from "@application/services/PosterDesignService";
import { PosterService } from "@application/services/PosterService";
import { CampaignId } from "@domain/campaign/CampaignId";
import { PosterDesignId } from "@domain/campaign/design/PosterDesignId";
import { PosterId } from "@domain/poster/PosterId";
import { NotFoundError } from "@domain/shared/NotFoundError";
import { ValidationError } from "@domain/shared/ValidationError";
import { UserId } from "@domain/user/UserId";

import { DrizzleCampaignPosterLookup } from "@infrastructure/repositories/DrizzleCampaignPosterLookup";
import { DrizzleCampaignRepository } from "@infrastructure/repositories/DrizzleCampaignRepository";
import { DrizzlePosterRepository } from "@infrastructure/repositories/DrizzlePosterRepository";

import { FakeBlobStore } from "../support/FakeBlobStore";
import { makePdf } from "../support/pdfs";
import { setUpTestDb } from "../support/pglite";
import { insertUser } from "../support/seeding";
import { FakeSessionProvider } from "./fakes/FakeSessionProvider";
import { InMemoryScanTargetCopy } from "./fakes/InMemoryScanTargetCopy";

const BASE_URL = "https://www.postertrace.app";
const qrPlacement = { x: 10, y: 20, size: 15, rotation: 45 };

const testDb = setUpTestDb();

let sessions: FakeSessionProvider;
let campaigns: DrizzleCampaignRepository;
let posters: DrizzlePosterRepository;
let campaignPosters: DrizzleCampaignPosterLookup;
let scanTargets: InMemoryScanTargetCopy;
let campaignService: CampaignService;
let service: PosterService;
let campaignId: string;
let designId: string;

async function addCampaignWithDesign() {
  const { id } = await campaignService.createCampaign({
    name: "Campaign",
    target: "https://example.com/",
  });
  await new PosterDesignService(sessions, campaigns).createPosterDesign(id, {
    image: new Blob([await makePdf()], { type: "application/pdf" }),
    qrPlacement,
  });
  const campaign = await campaignService.getMyCampaign(id);
  return { campaignId: id, designId: campaign!.posterDesigns[0].id };
}

/** Every stored poster of alice's campaigns, sorted by id. */
async function storedPosters() {
  const stored = [];
  for (const campaign of await campaigns.findAllByOwner(UserId.from("alice"))) {
    const ids = await campaignPosters.listPosterIds(campaign.id);
    for (const id of ids) {
      const poster = await posters.findById(id);
      stored.push({ id, designId: poster!.designId });
    }
  }
  return stored.sort((a, b) => a.id.localeCompare(b.id));
}

/** The posters' ids, sorted. */
function sortedIds(generated: { id: string }[]) {
  return generated.map(({ id }) => id).sort();
}

beforeEach(async () => {
  const { db } = testDb;
  await insertUser(db, "alice");
  await insertUser(db, "bob");
  sessions = new FakeSessionProvider("alice");
  campaigns = new DrizzleCampaignRepository(db, new FakeBlobStore());
  posters = new DrizzlePosterRepository(db);
  campaignPosters = new DrizzleCampaignPosterLookup(db);
  scanTargets = new InMemoryScanTargetCopy();
  campaignService = new CampaignService(
    sessions,
    campaigns,
    campaignPosters,
    scanTargets,
  );
  service = new PosterService(
    sessions,
    campaigns,
    posters,
    scanTargets,
    BASE_URL,
  );
  ({ campaignId, designId } = await addCampaignWithDesign());
});

describe("generatePosters", () => {
  it("stores the posters and returns each one's scan URL", async () => {
    const generated = await service.generatePosters(campaignId, designId, 3);

    expect(generated).toHaveLength(3);
    for (const poster of generated) {
      expect(PosterId.parse(poster.id)).toBe(poster.id);
      expect(poster.scanUrl).toBe(`${BASE_URL}/redirect/${poster.id}`);
    }
    expect(await storedPosters()).toEqual(
      sortedIds(generated).map((id) => ({ id, designId })),
    );
  });

  it("copies the campaign's target to the new posters, for the scan redirect", async () => {
    const generated = await service.generatePosters(campaignId, designId, 2);

    expect(Object.fromEntries(scanTargets.targets)).toEqual(
      Object.fromEntries(
        generated.map(({ id }) => [id, "https://example.com/"]),
      ),
    );
  });

  it("still returns the stored posters if the copy fails", async () => {
    // The redirect falls back to the database and copies the target itself.
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    scanTargets.fail = true;

    const generated = await service.generatePosters(campaignId, designId, 2);

    expect(generated).toHaveLength(2);
    expect((await storedPosters()).map(({ id }) => id)).toEqual(
      sortedIds(generated),
    );
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });

  it("builds the URL from a base URL with a trailing slash", async () => {
    service = new PosterService(
      sessions,
      campaigns,
      posters,
      scanTargets,
      `${BASE_URL}/`,
    );
    const [poster] = await service.generatePosters(campaignId, designId, 1);
    expect(poster.scanUrl).toBe(`${BASE_URL}/redirect/${poster.id}`);
  });

  it.each([0, 2.5])(
    "rejects a count of %s before storing anything",
    async (count) => {
      await expect(
        service.generatePosters(campaignId, designId, count),
      ).rejects.toThrow(ValidationError);
      expect(await storedPosters()).toEqual([]);
    },
  );

  it("throws NotFoundError for another user's design", async () => {
    sessions.signInAs("bob");
    await expect(
      service.generatePosters(campaignId, designId, 1),
    ).rejects.toThrow(NotFoundError);
    expect(await storedPosters()).toEqual([]);
  });

  it("throws NotFoundError for a design of a different campaign", async () => {
    const other = await addCampaignWithDesign();
    await expect(
      service.generatePosters(campaignId, other.designId, 1),
    ).rejects.toThrow(NotFoundError);
    expect(await storedPosters()).toEqual([]);
  });

  it.each([
    ["a non-UUID campaign id", () => ["1", designId]],
    ["an unknown campaign id", () => [CampaignId.generate(), designId]],
    ["a non-UUID design id", () => [campaignId, "1"]],
    ["an unknown design id", () => [campaignId, PosterDesignId.generate()]],
  ])("throws NotFoundError for %s", async (_case, ids) => {
    const [campaign, design] = ids();
    await expect(service.generatePosters(campaign, design, 1)).rejects.toThrow(
      NotFoundError,
    );
  });
});

describe("sampleScanUrl", () => {
  it("is a scan URL for a placeholder poster, so previews show the printed QR code", () => {
    expect(service.sampleScanUrl()).toBe(
      `${BASE_URL}/redirect/00000000-0000-0000-0000-000000000000`,
    );
  });

  it("is as long as a real poster's scan URL", async () => {
    // So its QR code has as many modules as the printed one.
    const [poster] = await service.generatePosters(campaignId, designId, 1);
    expect(service.sampleScanUrl()).toHaveLength(poster.scanUrl.length);
  });

  it("needs no one signed in", () => {
    sessions.signOut();
    expect(service.sampleScanUrl()).toMatch(/\/redirect\//);
  });
});

describe("when signed out", () => {
  it("throws NotAuthenticatedError, whatever the input", async () => {
    sessions.signOut();
    await expect(
      service.generatePosters(campaignId, designId, 1),
    ).rejects.toThrow(NotAuthenticatedError);
    await expect(
      service.generatePosters("not-a-uuid", "not-a-uuid", -1),
    ).rejects.toThrow(NotAuthenticatedError);
    expect(await storedPosters()).toEqual([]);
  });
});
