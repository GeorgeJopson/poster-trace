import { beforeEach, describe, expect, it } from "vitest";

import { NotAuthenticatedError } from "@application/errors/NotAuthenticatedError";
import type { PosterAnalyticsLookup } from "@application/ports/PosterAnalyticsLookup";
import { AnalyticsService } from "@application/services/AnalyticsService";
import { CampaignService } from "@application/services/CampaignService";
import { PosterDesignService } from "@application/services/PosterDesignService";
import { PosterService } from "@application/services/PosterService";
import { RegistrationService } from "@application/services/RegistrationService";
import { CampaignId } from "@domain/campaign/CampaignId";
import { PosterId } from "@domain/poster/PosterId";
import { NotFoundError } from "@domain/shared/NotFoundError";
import { DrizzleCampaignPosterLookup } from "@infrastructure/repositories/DrizzleCampaignPosterLookup";
import { DrizzleCampaignRepository } from "@infrastructure/repositories/DrizzleCampaignRepository";
import { DrizzlePosterAnalyticsLookup } from "@infrastructure/repositories/DrizzlePosterAnalyticsLookup";
import { DrizzlePosterRepository } from "@infrastructure/repositories/DrizzlePosterRepository";

import { FakeBlobStore } from "../support/FakeBlobStore";
import { makePdf } from "../support/pdfs";
import { setUpTestDb } from "../support/pglite";
import {
  insertScans,
  insertUser,
  setCampaignCreatedAt,
} from "../support/seeding";
import { FakeSessionProvider } from "./fakes/FakeSessionProvider";
import { InMemoryScanTargetCopy } from "./fakes/InMemoryScanTargetCopy";

const { TOP_POSTER_COUNT } = AnalyticsService;
const qrPlacement = { x: 10, y: 20, size: 15, rotation: 45 };
const createdAt = new Date("2026-11-02T09:41:07.000Z");
let now: Date;

const testDb = setUpTestDb();

let sessions: FakeSessionProvider;
let campaigns: DrizzleCampaignRepository;
let posterAnalytics: PosterAnalyticsLookup;
/** The campaign each design added by `addCampaign` or `addDesign` belongs to. */
let campaignOfDesign: Map<string, string>;
let campaignService: CampaignService;
let posterService: PosterService;
let registrationService: RegistrationService;
let service: AnalyticsService;

/** Adds a design to the campaign, returning its id. */
async function addDesign(campaignId: string) {
  await new PosterDesignService(sessions, campaigns).createPosterDesign(
    campaignId,
    {
      image: new Blob([await makePdf()], { type: "application/pdf" }),
      qrPlacement,
    },
  );
  const campaign = await campaignService.getMyCampaign(campaignId);
  const designId = campaign!.posterDesigns.at(-1)!.id;
  campaignOfDesign.set(designId, campaignId);
  return designId;
}

/** A campaign of the signed-in user, created at `createdAt`, with `designCount` designs. */
async function addCampaign(designCount: number) {
  const { id } = await campaignService.createCampaign({
    name: "Campaign",
    target: "https://example.com/",
  });
  await setCampaignCreatedAt(testDb.db, CampaignId.from(id), createdAt);
  const designIds = [];
  for (let i = 0; i < designCount; i++) designIds.push(await addDesign(id));
  return { campaignId: id, designIds };
}

/** A location at the given point. */
function at(latitude: number, longitude: number) {
  return { latitude, longitude };
}

/**
 * Generates a poster of the design with `scanCount` scans, all on the day the
 * campaign began, registered with `posterName` and `location` if a poster
 * name is given.
 */
async function addPoster(
  designId: string,
  scanCount: number,
  posterName?: string,
  location: { latitude: number; longitude: number } | null = null,
) {
  const [{ id }] = await posterService.generatePosters(
    campaignOfDesign.get(designId)!,
    designId,
    1,
  );
  if (posterName !== undefined) {
    await registrationService.register(id, posterName, location);
  }
  await addScans(id, ...Array<string>(scanCount).fill(createdAt.toISOString()));
  return id;
}

/** Records a scan of the poster at each of the ISO times. */
async function addScans(posterId: string, ...times: string[]) {
  await insertScans(
    testDb.db,
    PosterId.from(posterId),
    ...times.map((time) => new Date(time)),
  );
}

beforeEach(async () => {
  const { db } = testDb;
  await insertUser(db, "alice");
  await insertUser(db, "bob");
  sessions = new FakeSessionProvider("alice");
  campaigns = new DrizzleCampaignRepository(db, new FakeBlobStore());
  posterAnalytics = new DrizzlePosterAnalyticsLookup(db);
  campaignOfDesign = new Map();
  const scanTargets = new InMemoryScanTargetCopy();
  campaignService = new CampaignService(
    sessions,
    campaigns,
    new DrizzleCampaignPosterLookup(db),
    scanTargets,
  );
  posterService = new PosterService(
    sessions,
    campaigns,
    new DrizzlePosterRepository(db),
    scanTargets,
    "https://www.postertrace.app",
  );
  registrationService = new RegistrationService(
    new DrizzlePosterRepository(db),
    () => now,
  );
  now = new Date("2026-11-05T15:00:00.000Z");
  service = new AnalyticsService(
    sessions,
    campaigns,
    posterAnalytics,
    () => now,
  );
});

describe("getCampaignAnalytics", () => {
  it("reports no posters when none of the campaign's designs has any", async () => {
    const { campaignId } = await addCampaign(2);
    expect(await service.getCampaignAnalytics(campaignId)).toEqual({
      kind: "noPosters",
    });
  });

  it("gives each UTC day from the campaign's start day through today, with each design's scans on each day", async () => {
    const { campaignId, designIds } = await addCampaign(3);
    const [first, , third] = designIds;
    await addScans(
      await addPoster(first, 0),
      "2026-11-03T00:00:00.000Z",
      "2026-11-03T23:59:59.999Z",
    );
    await addScans(await addPoster(third, 0), "2026-11-05T14:59:59.999Z");

    expect(await service.getCampaignAnalytics(campaignId)).toMatchObject({
      kind: "posters",
      scansOverTime: {
        days: ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05"],
        dailyScansByDesign: [
          [0, 2, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 1],
        ],
      },
    });
  });

  it("leaves out scans dated after today", async () => {
    const { campaignId, designIds } = await addCampaign(1);
    await addScans(
      await addPoster(designIds[0], 0),
      "2026-11-06T00:00:00.000Z",
    );

    expect(await service.getCampaignAnalytics(campaignId)).toMatchObject({
      scansOverTime: { dailyScansByDesign: [[0, 0, 0, 0]] },
    });
  });

  it("splits days at midnight UTC", async () => {
    const { campaignId, designIds } = await addCampaign(1);
    await addPoster(designIds[0], 0);
    await setCampaignCreatedAt(
      testDb.db,
      CampaignId.from(campaignId),
      new Date("2026-11-02T23:59:59.999Z"),
    );
    now = new Date("2026-11-03T00:00:00.000Z");

    expect(await service.getCampaignAnalytics(campaignId)).toMatchObject({
      scansOverTime: { days: ["2026-11-02", "2026-11-03"] },
    });
  });

  it("lists the posters with the most scans, most first, with their poster names", async () => {
    const { campaignId, designIds } = await addCampaign(2);
    const [first, second] = designIds;
    const a = await addPoster(first, 1, "Library noticeboard");
    const b = await addPoster(second, 4, "Corner café");
    const c = await addPoster(first, 3, "Bus stop");
    await addPoster(second, 0, "Station");

    expect(await service.getCampaignAnalytics(campaignId)).toMatchObject({
      topPosters: [
        { posterId: b, posterName: "Corner café", scanCount: 4 },
        { posterId: c, posterName: "Bus stop", scanCount: 3 },
        { posterId: a, posterName: "Library noticeboard", scanCount: 1 },
      ],
    });
  });

  it("gives unregistered top posters no poster name", async () => {
    const { campaignId, designIds } = await addCampaign(1);
    const poster = await addPoster(designIds[0], 2);

    expect(await service.getCampaignAnalytics(campaignId)).toMatchObject({
      topPosters: [{ posterId: poster, posterName: null, scanCount: 2 }],
    });
  });

  it("maps the located posters with their scan counts, and counts the posters that aren't on the map", async () => {
    const { campaignId, designIds } = await addCampaign(2);
    const [first, second] = designIds;
    const a = await addPoster(first, 3, "Corner café", at(51.5, -0.12));
    const b = await addPoster(second, 0, "Library", at(51.6, -0.1));
    await addPoster(first, 5, "Station");
    await addPoster(second, 2);

    const analytics = await service.getCampaignAnalytics(campaignId);
    expect(analytics).toMatchObject({
      scanMap: {
        maxScanCount: 3,
        unmappedPosterCount: 2,
        posterCount: 4,
      },
    });
    if (analytics.kind !== "posters") return;
    expect(analytics.scanMap.posters).toHaveLength(2);
    expect(analytics.scanMap.posters).toEqual(
      expect.arrayContaining([
        { posterId: a, latitude: 51.5, longitude: -0.12, scanCount: 3 },
        { posterId: b, latitude: 51.6, longitude: -0.1, scanCount: 0 },
      ]),
    );
  });

  it("maps no posters when none is located", async () => {
    const { campaignId, designIds } = await addCampaign(1);
    await addPoster(designIds[0], 1, "Station");
    await addPoster(designIds[0], 4);

    expect(await service.getCampaignAnalytics(campaignId)).toMatchObject({
      scanMap: {
        posters: [],
        maxScanCount: 0,
        unmappedPosterCount: 2,
        posterCount: 2,
      },
    });
  });

  it("ignores other campaigns' posters", async () => {
    const { campaignId, designIds } = await addCampaign(1);
    const other = await addCampaign(1);
    await addPoster(other.designIds[0], 3);
    await addPoster(designIds[0], 0);

    expect(await service.getCampaignAnalytics(campaignId)).toEqual({
      kind: "posters",
      scansOverTime: {
        days: ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05"],
        dailyScansByDesign: [[0, 0, 0, 0]],
      },
      topPosters: [],
      scanMap: {
        posters: [],
        maxScanCount: 0,
        unmappedPosterCount: 1,
        posterCount: 1,
      },
    });
  });

  it("leaves out posters of designs the campaign didn't have when it was loaded", async () => {
    const { campaignId, designIds } = await addCampaign(1);
    await addPoster(designIds[0], 1, "Station", at(51.5, -0.12));
    // A design, with a scanned poster, added after the service loads the
    // campaign but before it reads the posters.
    const lookup = posterAnalytics;
    service = new AnalyticsService(
      sessions,
      campaigns,
      {
        async summarisePosters(id) {
          const late = await addDesign(campaignId);
          const poster = await addPoster(
            late,
            0,
            "Corner café",
            at(51.6, -0.1),
          );
          await addScans(poster, ...Array(4).fill("2026-11-03T12:00:00.000Z"));
          return lookup.summarisePosters(id);
        },
        countDailyScans: (id) => lookup.countDailyScans(id),
      },
      () => now,
    );

    expect(await service.getCampaignAnalytics(campaignId)).toMatchObject({
      // Station's one scan, on the day the campaign began.
      scansOverTime: { dailyScansByDesign: [[1, 0, 0, 0]] },
      topPosters: [{ posterName: "Station", scanCount: 1 }],
      scanMap: { maxScanCount: 1, unmappedPosterCount: 0, posterCount: 1 },
    });
  });

  it(`lists at most ${TOP_POSTER_COUNT} posters, ordering ones with the same scan count by id`, async () => {
    const { campaignId, designIds } = await addCampaign(1);
    const ids: string[] = [];
    for (let i = 0; i <= TOP_POSTER_COUNT; i++) {
      ids.push(await addPoster(designIds[0], 2));
    }

    const analytics = await service.getCampaignAnalytics(campaignId);
    expect(analytics.kind).toBe("posters");
    if (analytics.kind !== "posters") return;
    expect(analytics.topPosters.map(({ posterId }) => posterId)).toEqual(
      ids.toSorted().slice(0, TOP_POSTER_COUNT),
    );
  });

  it("throws NotFoundError for another user's campaign", async () => {
    const { campaignId } = await addCampaign(1);
    sessions.signInAs("bob");
    await expect(service.getCampaignAnalytics(campaignId)).rejects.toThrow(
      NotFoundError,
    );
  });

  it.each([
    ["a non-UUID campaign id", () => "1"],
    ["an unknown campaign id", () => CampaignId.generate()],
  ])("throws NotFoundError for %s", async (_case, campaignId) => {
    await expect(service.getCampaignAnalytics(campaignId())).rejects.toThrow(
      NotFoundError,
    );
  });

  it("throws NotAuthenticatedError when signed out, whatever the input", async () => {
    const { campaignId } = await addCampaign(1);
    sessions.signOut();
    await expect(service.getCampaignAnalytics(campaignId)).rejects.toThrow(
      NotAuthenticatedError,
    );
    await expect(service.getCampaignAnalytics("not-a-uuid")).rejects.toThrow(
      NotAuthenticatedError,
    );
  });
});
