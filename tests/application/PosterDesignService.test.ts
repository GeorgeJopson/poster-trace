import { beforeEach, describe, expect, it, vi } from "vitest";

import { NotAuthenticatedError } from "@application/errors/NotAuthenticatedError";
import { CampaignId } from "@domain/campaign/CampaignId";
import { PosterDesignId } from "@domain/campaign/design/PosterDesignId";
import { NotFoundError } from "@domain/shared/NotFoundError";
import { ValidationError } from "@domain/shared/ValidationError";

import { QR_PLACEMENT } from "../support/campaignDefaults";
import { designUpload, makePdf } from "../support/pdfs";
import { setUpServices } from "./serviceFixture";

/** A one-page portrait A4 PDF, which every test design starts from. */
let a4Pdf: Uint8Array<ArrayBuffer>;

const fixture = setUpServices();

let campaignId: CampaignId;

beforeEach(async () => {
  a4Pdf ??= await makePdf(1);
  campaignId = await fixture.addCampaign();
});

describe("createPosterDesign", () => {
  it("adds a design to the campaign, with its image", async () => {
    await fixture.posterDesignService.createPosterDesign(campaignId, {
      image: designUpload(a4Pdf),
      qrPlacement: QR_PLACEMENT,
    });

    const campaign = await fixture.campaignService.getMyCampaign(campaignId);
    expect(campaign?.posterDesigns).toEqual([
      { id: expect.any(String), qrPlacement: QR_PLACEMENT },
    ]);
    const designId = campaign!.posterDesigns[0].id;
    expect(PosterDesignId.parse(designId)).toBe(designId);

    const stored =
      await fixture.posterDesignService.getMyPosterDesignImage(designId);
    expect(stored?.contentType).toBe("application/pdf");
    expect(
      new Uint8Array(await new Response(stored?.data).arrayBuffer()),
    ).toEqual(a4Pdf);
  });

  it("keeps the campaign's other designs", async () => {
    await fixture.posterDesignService.createPosterDesign(campaignId, {
      image: designUpload(a4Pdf),
      qrPlacement: QR_PLACEMENT,
    });
    await fixture.posterDesignService.createPosterDesign(campaignId, {
      image: designUpload(a4Pdf),
      qrPlacement: { ...QR_PLACEMENT, x: 50 },
    });
    const campaign = await fixture.campaignService.getMyCampaign(campaignId);
    expect(campaign?.posterDesigns.map((d) => d.qrPlacement.x)).toEqual([
      10, 50,
    ]);
  });

  it.each([
    [
      "an out-of-range QR value",
      {
        image: designUpload(a4Pdf),
        qrPlacement: { ...QR_PLACEMENT, rotation: -3 },
      },
    ],
    [
      "a NaN QR value",
      { image: designUpload(a4Pdf), qrPlacement: { ...QR_PLACEMENT, x: NaN } },
    ],
    [
      "a non-PDF file",
      { image: designUpload("hello", "text/plain"), qrPlacement: QR_PLACEMENT },
    ],
    [
      "a PNG",
      {
        image: designUpload("\x89PNG\r\n\x1a\npng", "image/png"),
        qrPlacement: QR_PLACEMENT,
      },
    ],
    [
      "a text file labelled as a PDF",
      {
        image: designUpload("not a pdf"),
        qrPlacement: QR_PLACEMENT,
      },
    ],
    [
      "an unreadable PDF",
      {
        image: designUpload("%PDF-1.7 garbage"),
        qrPlacement: QR_PLACEMENT,
      },
    ],
    ["an empty file", { image: designUpload(""), qrPlacement: QR_PLACEMENT }],
  ])("rejects %s before storing anything", async (_case, input) => {
    await expect(
      fixture.posterDesignService.createPosterDesign(campaignId, input),
    ).rejects.toThrow(ValidationError);
    expect(fixture.designImages.blobs.size).toBe(0);
    expect(
      (await fixture.campaignService.getMyCampaign(campaignId))?.posterDesigns,
    ).toEqual([]);
  });

  it("rejects a PDF with more than one page", async () => {
    await expect(
      fixture.posterDesignService.createPosterDesign(campaignId, {
        image: designUpload(await makePdf(2)),
        qrPlacement: QR_PLACEMENT,
      }),
    ).rejects.toThrow(
      new ValidationError("The PDF must have exactly one page."),
    );
    expect(fixture.designImages.blobs.size).toBe(0);
  });

  it("rejects a PDF that isn't portrait A4", async () => {
    await expect(
      fixture.posterDesignService.createPosterDesign(campaignId, {
        image: designUpload(await makePdf(1, [612, 792])),
        qrPlacement: QR_PLACEMENT,
      }),
    ).rejects.toThrow(
      new ValidationError("The PDF's page must be portrait A4 (210 x 297 mm)."),
    );
    expect(fixture.designImages.blobs.size).toBe(0);
  });

  it("rejects a PDF that can't be read", async () => {
    await expect(
      fixture.posterDesignService.createPosterDesign(campaignId, {
        image: designUpload("%PDF-1.7 garbage"),
        qrPlacement: QR_PLACEMENT,
      }),
    ).rejects.toThrow(new ValidationError("This PDF can't be read."));
  });

  it("stores a file's real format, whatever type it was uploaded as", async () => {
    // So a PDF can't be served inline by uploading it as an image.
    await fixture.posterDesignService.createPosterDesign(campaignId, {
      image: designUpload(a4Pdf, "image/png"),
      qrPlacement: QR_PLACEMENT,
    });
    const designId = (await fixture.campaignService.getMyCampaign(campaignId))!
      .posterDesigns[0].id;
    const stored =
      await fixture.posterDesignService.getMyPosterDesignImage(designId);
    expect(stored?.contentType).toBe("application/pdf");
  });

  it("checks a PDF uploaded as an image", async () => {
    await expect(
      fixture.posterDesignService.createPosterDesign(campaignId, {
        image: designUpload(await makePdf(2), "image/png"),
        qrPlacement: QR_PLACEMENT,
      }),
    ).rejects.toThrow(
      new ValidationError("The PDF must have exactly one page."),
    );
  });

  it("throws NotFoundError for another user's campaign", async () => {
    fixture.sessions.signInAs("bob");
    await expect(
      fixture.posterDesignService.createPosterDesign(campaignId, {
        image: designUpload(a4Pdf),
        qrPlacement: QR_PLACEMENT,
      }),
    ).rejects.toThrow(new NotFoundError("Campaign not found"));
    expect(fixture.designImages.blobs.size).toBe(0);
  });

  it("throws NotFoundError for a non-UUID or unknown campaign id", async () => {
    for (const id of ["1", CampaignId.generate()]) {
      await expect(
        fixture.posterDesignService.createPosterDesign(id, {
          image: designUpload(a4Pdf),
          qrPlacement: QR_PLACEMENT,
        }),
      ).rejects.toThrow(new NotFoundError("Campaign not found"));
    }
  });
});

describe("getMyPosterDesignImage", () => {
  let designId: PosterDesignId;

  beforeEach(async () => {
    designId = await fixture.addDesign(campaignId, {
      image: designUpload(a4Pdf),
    });
  });

  it("returns null for another user's design", async () => {
    fixture.sessions.signInAs("bob");
    expect(
      await fixture.posterDesignService.getMyPosterDesignImage(designId),
    ).toBeNull();
  });

  it.each(["1", "not-a-uuid"])(
    "returns null for the non-UUID id %j without looking it up",
    async (id) => {
      const findDesignImageForOwner = vi.spyOn(
        fixture.campaigns,
        "findDesignImageForOwner",
      );
      expect(
        await fixture.posterDesignService.getMyPosterDesignImage(id),
      ).toBeNull();
      expect(findDesignImageForOwner).not.toHaveBeenCalled();
    },
  );

  it("returns null for an unknown id", async () => {
    expect(
      await fixture.posterDesignService.getMyPosterDesignImage(
        PosterDesignId.generate(),
      ),
    ).toBeNull();
  });
});

describe("when signed out", () => {
  it("throws NotAuthenticatedError, whatever the input", async () => {
    fixture.sessions.signOut();
    await expect(
      fixture.posterDesignService.createPosterDesign(campaignId, {
        image: designUpload(a4Pdf),
        qrPlacement: QR_PLACEMENT,
      }),
    ).rejects.toThrow(NotAuthenticatedError);
    await expect(
      fixture.posterDesignService.createPosterDesign("not-a-uuid", {
        image: designUpload(a4Pdf, "text/plain"),
        qrPlacement: { ...QR_PLACEMENT, x: -1 },
      }),
    ).rejects.toThrow(NotAuthenticatedError);
    await expect(
      fixture.posterDesignService.getMyPosterDesignImage("not-a-uuid"),
    ).rejects.toThrow(NotAuthenticatedError);
    expect(fixture.designImages.blobs.size).toBe(0);
  });
});
