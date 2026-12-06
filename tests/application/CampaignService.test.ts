import { describe, expect, it } from "vitest";

import { NotAuthenticatedError } from "@application/errors/NotAuthenticatedError";
import { ScanTargetCopyError } from "@application/errors/ScanTargetCopyError";
import { CampaignId } from "@domain/campaign/CampaignId";
import { NotFoundError } from "@domain/shared/NotFoundError";
import { ValidationError } from "@domain/shared/ValidationError";

import { CAMPAIGN_FIELDS, QR_PLACEMENT } from "../support/campaignDefaults";
import { setCampaignCreatedAt } from "../support/seeding";
import { setUpServices } from "./serviceFixture";

const fixture = setUpServices();

describe("createCampaign", () => {
  it("creates a campaign for the signed-in user", async () => {
    const dto = await fixture.campaignService.createCampaign({
      name: "Summer",
      target: "  https://example.com/summer  ",
    });

    expect(CampaignId.parse(dto.id)).toBe(dto.id);
    expect(dto).toEqual({
      id: dto.id,
      name: "Summer",
      target: "https://example.com/summer",
      posterDesigns: [],
    });
    expect(await fixture.campaignService.listMyCampaigns()).toEqual([dto]);
    fixture.sessions.signInAs("bob");
    expect(await fixture.campaignService.listMyCampaigns()).toEqual([]);
  });

  it("rejects an invalid target without storing anything", async () => {
    await expect(
      fixture.campaignService.createCampaign({
        name: "Bad",
        target: "not a url",
      }),
    ).rejects.toThrow(ValidationError);
    expect(await fixture.campaignService.listMyCampaigns()).toEqual([]);
  });
});

describe("listMyCampaigns", () => {
  it("lists only the user's campaigns, in creation order", async () => {
    const first = await fixture.campaignService.createCampaign({
      ...CAMPAIGN_FIELDS,
      name: "First",
    });
    fixture.sessions.signInAs("bob");
    await fixture.campaignService.createCampaign({
      ...CAMPAIGN_FIELDS,
      name: "Bob's",
    });
    fixture.sessions.signInAs("alice");
    const second = await fixture.campaignService.createCampaign({
      ...CAMPAIGN_FIELDS,
      name: "Second",
    });
    // PGlite's clock ticks in milliseconds, so the two would often be
    // stamped with the same time.
    await setCampaignCreatedAt(
      fixture.db,
      CampaignId.from(first.id),
      new Date("2026-01-01T09:00:00Z"),
    );
    await setCampaignCreatedAt(
      fixture.db,
      CampaignId.from(second.id),
      new Date("2026-01-01T09:01:00Z"),
    );

    const list = await fixture.campaignService.listMyCampaigns();
    expect(list.map(({ id }) => id)).toEqual([first.id, second.id]);
  });
});

describe("getMyCampaign", () => {
  it("returns the user's campaign", async () => {
    const created =
      await fixture.campaignService.createCampaign(CAMPAIGN_FIELDS);
    expect(await fixture.campaignService.getMyCampaign(created.id)).toEqual(
      created,
    );
  });

  it("returns null for another user's campaign", async () => {
    const created =
      await fixture.campaignService.createCampaign(CAMPAIGN_FIELDS);
    fixture.sessions.signInAs("bob");
    expect(await fixture.campaignService.getMyCampaign(created.id)).toBeNull();
  });

  it.each(["1", "not-a-uuid", ""])(
    "returns null for the non-UUID id %j",
    async (id) => {
      expect(await fixture.campaignService.getMyCampaign(id)).toBeNull();
    },
  );

  it("returns null for an unknown id", async () => {
    expect(
      await fixture.campaignService.getMyCampaign(CampaignId.generate()),
    ).toBeNull();
  });
});

describe("updateCampaign", () => {
  it("updates the name and target", async () => {
    const { id } =
      await fixture.campaignService.createCampaign(CAMPAIGN_FIELDS);
    await fixture.campaignService.updateCampaign(id, {
      name: "Renamed",
      target: " https://example.com/new ",
    });
    expect(await fixture.campaignService.getMyCampaign(id)).toMatchObject({
      name: "Renamed",
      target: "https://example.com/new",
    });
  });

  it("keeps the campaign's designs and their images", async () => {
    const id = await fixture.addCampaign();
    await fixture.addDesign(id);

    await fixture.campaignService.updateCampaign(id, CAMPAIGN_FIELDS);

    const campaign = await fixture.campaignService.getMyCampaign(id);
    expect(campaign?.posterDesigns).toEqual([
      { id: expect.any(String), qrPlacement: QR_PLACEMENT },
    ]);
    expect(fixture.designImages.blobs.size).toBe(1);
    expect(
      await fixture.posterDesignService.getMyPosterDesignImage(
        campaign!.posterDesigns[0].id,
      ),
    ).not.toBeNull();
  });

  it("throws NotFoundError for another user's campaign", async () => {
    const { id } =
      await fixture.campaignService.createCampaign(CAMPAIGN_FIELDS);
    fixture.sessions.signInAs("bob");
    await expect(
      fixture.campaignService.updateCampaign(id, CAMPAIGN_FIELDS),
    ).rejects.toThrow(new NotFoundError("Campaign not found"));
    fixture.sessions.signInAs("alice");
    expect(await fixture.campaignService.getMyCampaign(id)).toMatchObject({
      name: "Campaign",
    });
  });

  it("throws NotFoundError for a non-UUID or unknown id", async () => {
    await expect(
      fixture.campaignService.updateCampaign("1", CAMPAIGN_FIELDS),
    ).rejects.toThrow(new NotFoundError("Campaign not found"));
    await expect(
      fixture.campaignService.updateCampaign(
        CampaignId.generate(),
        CAMPAIGN_FIELDS,
      ),
    ).rejects.toThrow(new NotFoundError("Campaign not found"));
  });

  it("copies a changed target to every poster of the campaign, for the scan redirect", async () => {
    const {
      campaignId: id,
      designIds: [first, second],
    } = await fixture.addCampaignWithDesigns(2);
    const ids = [
      ...(await fixture.addPosters(id, first, 2)),
      ...(await fixture.addPosters(id, second, 1)),
    ];
    const other = await fixture.addCampaignWithDesigns(1);
    const [otherId] = await fixture.addPosters(
      other.campaignId,
      other.designIds[0],
      1,
    );

    await fixture.campaignService.updateCampaign(id, {
      ...CAMPAIGN_FIELDS,
      target: "https://example.com/new",
    });

    for (const posterId of ids) {
      expect(fixture.scanTargets.targets.get(posterId)).toBe(
        "https://example.com/new",
      );
    }
    expect(fixture.scanTargets.targets.get(otherId)).toBe(
      CAMPAIGN_FIELDS.target,
    );
  });

  it("repairs a copy a failure left behind when the campaign is saved again", async () => {
    const {
      campaignId: id,
      designIds: [designId],
    } = await fixture.addCampaignWithDesigns(1);
    const [posterId] = await fixture.addPosters(id, designId, 1);
    const changed = { ...CAMPAIGN_FIELDS, target: "https://example.com/new" };
    fixture.scanTargets.fail = true;
    await expect(
      fixture.campaignService.updateCampaign(id, changed),
    ).rejects.toThrow();

    fixture.scanTargets.fail = false;
    await fixture.campaignService.updateCampaign(id, changed);

    expect(fixture.scanTargets.targets.get(posterId)).toBe(
      "https://example.com/new",
    );
  });

  it("throws ScanTargetCopyError if the copy fails, having saved the campaign", async () => {
    const {
      campaignId: id,
      designIds: [designId],
    } = await fixture.addCampaignWithDesigns(1);
    await fixture.addPosters(id, designId, 1);
    fixture.scanTargets.fail = true;

    const updating = fixture.campaignService.updateCampaign(id, {
      name: "Renamed",
      target: "https://example.com/new",
    });

    await expect(updating).rejects.toThrow(ScanTargetCopyError);
    await expect(updating).rejects.toMatchObject({
      message:
        "Your changes were saved, but your posters may still send scanners to the old target. Save again to retry.",
      cause: new Error("Couldn't copy the targets"),
    });

    expect(await fixture.campaignService.getMyCampaign(id)).toMatchObject({
      name: "Renamed",
      target: "https://example.com/new",
    });
  });

  it("rejects an invalid target without saving", async () => {
    const { id } =
      await fixture.campaignService.createCampaign(CAMPAIGN_FIELDS);
    await expect(
      fixture.campaignService.updateCampaign(id, {
        name: "Renamed",
        target: "ftp://x",
      }),
    ).rejects.toThrow(ValidationError);
    expect(await fixture.campaignService.getMyCampaign(id)).toMatchObject({
      name: "Campaign",
    });
  });
});

describe("when signed out", () => {
  it("throws NotAuthenticatedError from every use case, whatever the input", async () => {
    const { id } =
      await fixture.campaignService.createCampaign(CAMPAIGN_FIELDS);
    fixture.sessions.signOut();

    await expect(fixture.campaignService.listMyCampaigns()).rejects.toThrow(
      NotAuthenticatedError,
    );
    for (const campaignId of [id, "not-a-uuid"]) {
      await expect(
        fixture.campaignService.getMyCampaign(campaignId),
      ).rejects.toThrow(NotAuthenticatedError);
      await expect(
        fixture.campaignService.updateCampaign(campaignId, {
          name: "",
          target: "invalid",
        }),
      ).rejects.toThrow(NotAuthenticatedError);
    }
    await expect(
      fixture.campaignService.createCampaign({ name: "", target: "invalid" }),
    ).rejects.toThrow(NotAuthenticatedError);
  });
});
