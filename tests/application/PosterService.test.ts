import { beforeEach, describe, expect, it, vi } from "vitest";

import { NotAuthenticatedError } from "@application/errors/NotAuthenticatedError";
import { PosterService } from "@application/services/PosterService";
import { CampaignId } from "@domain/campaign/CampaignId";
import { PosterDesignId } from "@domain/campaign/design/PosterDesignId";
import { PosterId } from "@domain/poster/PosterId";
import { NotFoundError } from "@domain/shared/NotFoundError";
import { ValidationError } from "@domain/shared/ValidationError";
import { UserId } from "@domain/user/UserId";

import { BASE_URL, setUpServices } from "./serviceFixture";

const fixture = setUpServices();

let campaignId: CampaignId;
let designId: PosterDesignId;

/** Every stored poster of alice's campaigns, sorted by id. */
async function storedPosters() {
  const stored = [];
  const campaigns = await fixture.campaigns.findAllByOwner(
    UserId.from("alice"),
  );
  for (const campaign of campaigns) {
    for (const id of await fixture.campaignPosters.listPosterIds(campaign.id)) {
      const poster = await fixture.posters.findById(id);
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
  ({
    campaignId,
    designIds: [designId],
  } = await fixture.addCampaignWithDesigns(1));
});

describe("generatePosters", () => {
  it("stores the posters and returns each one's scan URL", async () => {
    const generated = await fixture.posterService.generatePosters(
      campaignId,
      designId,
      3,
    );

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
    const generated = await fixture.posterService.generatePosters(
      campaignId,
      designId,
      2,
    );

    expect(Object.fromEntries(fixture.scanTargets.targets)).toEqual(
      Object.fromEntries(
        generated.map(({ id }) => [id, "https://example.com/"]),
      ),
    );
  });

  it("still returns the stored posters if the copy fails", async () => {
    // The redirect falls back to the database and copies the target itself.
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    fixture.scanTargets.fail = true;

    const generated = await fixture.posterService.generatePosters(
      campaignId,
      designId,
      2,
    );

    expect(generated).toHaveLength(2);
    expect((await storedPosters()).map(({ id }) => id)).toEqual(
      sortedIds(generated),
    );
    expect(error).toHaveBeenCalledWith(
      "Couldn't copy the new posters' target",
      new Error("Couldn't copy the targets"),
    );
    error.mockRestore();
  });

  it("builds the URL from a base URL with a trailing slash", async () => {
    const service = new PosterService(
      fixture.sessions,
      fixture.campaigns,
      fixture.posters,
      fixture.scanTargets,
      `${BASE_URL}/`,
    );
    const [poster] = await service.generatePosters(campaignId, designId, 1);
    expect(poster.scanUrl).toBe(`${BASE_URL}/redirect/${poster.id}`);
  });

  it.each([0, 2.5])(
    "rejects a count of %s before storing anything",
    async (count) => {
      await expect(
        fixture.posterService.generatePosters(campaignId, designId, count),
      ).rejects.toThrow(ValidationError);
      expect(await storedPosters()).toEqual([]);
    },
  );

  it("throws NotFoundError for another user's design", async () => {
    fixture.sessions.signInAs("bob");
    await expect(
      fixture.posterService.generatePosters(campaignId, designId, 1),
    ).rejects.toThrow(new NotFoundError("Poster design not found"));
    expect(await storedPosters()).toEqual([]);
  });

  it("throws NotFoundError for a design of a different campaign", async () => {
    const {
      designIds: [otherDesignId],
    } = await fixture.addCampaignWithDesigns(1);
    await expect(
      fixture.posterService.generatePosters(campaignId, otherDesignId, 1),
    ).rejects.toThrow(new NotFoundError("Poster design not found"));
    expect(await storedPosters()).toEqual([]);
  });

  it.each([
    ["a non-UUID campaign id", () => ["1", designId]],
    ["an unknown campaign id", () => [CampaignId.generate(), designId]],
    ["a non-UUID design id", () => [campaignId, "1"]],
    ["an unknown design id", () => [campaignId, PosterDesignId.generate()]],
  ])("throws NotFoundError for %s", async (_case, ids) => {
    const [campaign, design] = ids();
    await expect(
      fixture.posterService.generatePosters(campaign, design, 1),
    ).rejects.toThrow(new NotFoundError("Poster design not found"));
  });
});

describe("sampleScanUrl", () => {
  it("is a scan URL for a placeholder poster, so previews show the printed QR code", () => {
    expect(fixture.posterService.sampleScanUrl()).toBe(
      `${BASE_URL}/redirect/00000000-0000-0000-0000-000000000000`,
    );
  });

  it("is as long as a real poster's scan URL", async () => {
    // So its QR code has as many modules as the printed one.
    const [poster] = await fixture.posterService.generatePosters(
      campaignId,
      designId,
      1,
    );
    expect(fixture.posterService.sampleScanUrl()).toHaveLength(
      poster.scanUrl.length,
    );
  });

  it("needs no one signed in", () => {
    fixture.sessions.signOut();
    expect(fixture.posterService.sampleScanUrl()).toMatch(/\/redirect\//);
  });
});

describe("when signed out", () => {
  it("throws NotAuthenticatedError, whatever the input", async () => {
    fixture.sessions.signOut();
    await expect(
      fixture.posterService.generatePosters(campaignId, designId, 1),
    ).rejects.toThrow(NotAuthenticatedError);
    await expect(
      fixture.posterService.generatePosters("not-a-uuid", "not-a-uuid", -1),
    ).rejects.toThrow(NotAuthenticatedError);
    expect(await storedPosters()).toEqual([]);
  });
});
