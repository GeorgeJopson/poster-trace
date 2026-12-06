import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { RegistrationLocationInput } from "@application/dto/inputs";
import { NotAuthenticatedError } from "@application/errors/NotAuthenticatedError";
import { AnalyticsService } from "@application/services/AnalyticsService";
import { CampaignId } from "@domain/campaign/CampaignId";
import type { PosterDesignId } from "@domain/campaign/design/PosterDesignId";
import { PosterId } from "@domain/poster/PosterId";
import { NotFoundError } from "@domain/shared/NotFoundError";
import { campaign } from "@infrastructure/db/schema";
import { DrizzlePosterAnalyticsLookup } from "@infrastructure/repositories/DrizzlePosterAnalyticsLookup";

import { insertScans, setCampaignCreatedAt } from "../support/seeding";
import { setUpServices } from "./serviceFixture";

const { TOP_POSTER_COUNT } = AnalyticsService;
const createdAt = new Date("2026-11-02T09:41:07.000Z");

const fixture = setUpServices();

/** The campaign each design added by `addCampaign` or `addDesign` belongs to. */
let campaignOfDesign: Map<PosterDesignId, CampaignId>;

beforeEach(() => {
  fixture.now = new Date("2026-11-05T15:00:00.000Z");
  campaignOfDesign = new Map();
});

afterEach(() => {
  vi.useRealTimers();
});

/** Adds a design to the campaign, returning its id. */
async function addDesign(campaignId: CampaignId) {
  const designId = await fixture.addDesign(campaignId);
  campaignOfDesign.set(designId, campaignId);
  return designId;
}

/** A campaign of the signed-in user, created at `createdAt`, with `designCount` designs. */
async function addCampaign(designCount: number) {
  const added = await fixture.addCampaignWithDesigns(designCount);
  await setCampaignCreatedAt(fixture.db, added.campaignId, createdAt);
  for (const designId of added.designIds) {
    campaignOfDesign.set(designId, added.campaignId);
  }
  return added;
}

/** A location at the given point. */
function at(latitude: number, longitude: number): RegistrationLocationInput {
  return { latitude, longitude };
}

/**
 * Generates a poster of the design with `scanCount` scans, all on the day the
 * campaign began, registered with `posterName` and `location` if a poster
 * name is given.
 */
async function addPoster(
  designId: PosterDesignId,
  scanCount: number,
  posterName?: string,
  location: RegistrationLocationInput | null = null,
) {
  const [posterId] = await fixture.addPosters(
    campaignOfDesign.get(designId)!,
    designId,
    1,
  );
  if (posterName !== undefined) {
    await fixture.registrationService.register(posterId, posterName, location);
  }
  await addScans(
    posterId,
    ...Array<string>(scanCount).fill(createdAt.toISOString()),
  );
  return posterId;
}

/** Records a scan of the poster at each of the ISO times. */
async function addScans(posterId: PosterId, ...times: string[]) {
  await insertScans(
    fixture.db,
    posterId,
    ...times.map((time) => new Date(time)),
  );
}

describe("getCampaignAnalytics", () => {
  it("reports no posters when none of the campaign's designs has any", async () => {
    const { campaignId } = await addCampaign(2);
    expect(
      await fixture.analyticsService.getCampaignAnalytics(campaignId),
    ).toEqual({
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

    expect(
      await fixture.analyticsService.getCampaignAnalytics(campaignId),
    ).toMatchObject({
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

  it("ends on today by the system clock when given no clock", async () => {
    const { campaignId, designIds } = await addCampaign(1);
    await addPoster(designIds[0], 1);
    vi.useFakeTimers({
      now: new Date("2026-11-04T08:00:00.000Z"),
      toFake: ["Date"],
    });
    const service = new AnalyticsService(
      fixture.sessions,
      fixture.campaigns,
      new DrizzlePosterAnalyticsLookup(fixture.db),
    );

    expect(await service.getCampaignAnalytics(campaignId)).toMatchObject({
      scansOverTime: { days: ["2026-11-02", "2026-11-03", "2026-11-04"] },
    });
  });

  it("leaves out scans dated after today", async () => {
    const { campaignId, designIds } = await addCampaign(1);
    await addScans(
      await addPoster(designIds[0], 0),
      "2026-11-06T00:00:00.000Z",
    );

    expect(
      await fixture.analyticsService.getCampaignAnalytics(campaignId),
    ).toMatchObject({
      scansOverTime: { dailyScansByDesign: [[0, 0, 0, 0]] },
    });
  });

  it("splits days at midnight UTC", async () => {
    const { campaignId, designIds } = await addCampaign(1);
    await addPoster(designIds[0], 0);
    await setCampaignCreatedAt(
      fixture.db,
      campaignId,
      new Date("2026-11-02T23:59:59.999Z"),
    );
    fixture.now = new Date("2026-11-03T00:00:00.000Z");

    expect(
      await fixture.analyticsService.getCampaignAnalytics(campaignId),
    ).toMatchObject({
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

    expect(
      await fixture.analyticsService.getCampaignAnalytics(campaignId),
    ).toMatchObject({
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

    expect(
      await fixture.analyticsService.getCampaignAnalytics(campaignId),
    ).toMatchObject({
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

    const analytics =
      await fixture.analyticsService.getCampaignAnalytics(campaignId);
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

    expect(
      await fixture.analyticsService.getCampaignAnalytics(campaignId),
    ).toMatchObject({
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

    expect(
      await fixture.analyticsService.getCampaignAnalytics(campaignId),
    ).toEqual({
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
    class LateDesignLookup extends DrizzlePosterAnalyticsLookup {
      override async summarisePosters(id: CampaignId) {
        const late = await addDesign(campaignId);
        const poster = await addPoster(late, 0, "Corner café", at(51.6, -0.1));
        await addScans(poster, ...Array(4).fill("2026-11-03T12:00:00.000Z"));
        return super.summarisePosters(id);
      }
    }
    const service = new AnalyticsService(
      fixture.sessions,
      fixture.campaigns,
      new LateDesignLookup(fixture.db),
      () => fixture.now,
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
    const ids: PosterId[] = [];
    for (let i = 0; i <= TOP_POSTER_COUNT; i++) {
      ids.push(await addPoster(designIds[0], 2));
    }

    // The database happens to return posters in id order, so hand them over
    // in reverse id order, leaving the tie-break to the service.
    class ReverseIdOrderLookup extends DrizzlePosterAnalyticsLookup {
      override async summarisePosters(id: CampaignId) {
        return (await super.summarisePosters(id)).sort((a, b) =>
          b.posterId.localeCompare(a.posterId),
        );
      }
    }
    const service = new AnalyticsService(
      fixture.sessions,
      fixture.campaigns,
      new ReverseIdOrderLookup(fixture.db),
      () => fixture.now,
    );

    const analytics = await service.getCampaignAnalytics(campaignId);
    expect(analytics.kind).toBe("posters");
    if (analytics.kind !== "posters") return;
    expect(analytics.topPosters.map(({ posterId }) => posterId)).toEqual(
      ids.toSorted().slice(0, TOP_POSTER_COUNT),
    );
  });

  it("throws NotFoundError for another user's campaign", async () => {
    const { campaignId } = await addCampaign(1);
    fixture.sessions.signInAs("bob");
    await expect(
      fixture.analyticsService.getCampaignAnalytics(campaignId),
    ).rejects.toThrow(new NotFoundError("Campaign not found"));
  });

  it.each([
    ["a non-UUID campaign id", () => "1"],
    ["an unknown campaign id", () => CampaignId.generate()],
  ])("throws NotFoundError for %s", async (_case, campaignId) => {
    await expect(
      fixture.analyticsService.getCampaignAnalytics(campaignId()),
    ).rejects.toThrow(new NotFoundError("Campaign not found"));
  });

  it("throws NotFoundError if the campaign is deleted while it's read", async () => {
    const { campaignId, designIds } = await addCampaign(1);
    await addPoster(designIds[0], 1, "Station", at(51.5, -0.12));
    // The campaign is deleted after the service loads it, but before it
    // counts the daily scans.
    class DeletingLookup extends DrizzlePosterAnalyticsLookup {
      override async countDailyScans(id: CampaignId) {
        await fixture.db.delete(campaign).where(eq(campaign.id, id));
        return super.countDailyScans(id);
      }
    }
    const service = new AnalyticsService(
      fixture.sessions,
      fixture.campaigns,
      new DeletingLookup(fixture.db),
      () => fixture.now,
    );

    await expect(service.getCampaignAnalytics(campaignId)).rejects.toThrow(
      new NotFoundError("Campaign not found"),
    );
  });

  it("throws NotAuthenticatedError when signed out, whatever the input", async () => {
    const { campaignId } = await addCampaign(1);
    fixture.sessions.signOut();
    await expect(
      fixture.analyticsService.getCampaignAnalytics(campaignId),
    ).rejects.toThrow(NotAuthenticatedError);
    await expect(
      fixture.analyticsService.getCampaignAnalytics("not-a-uuid"),
    ).rejects.toThrow(NotAuthenticatedError);
  });
});
