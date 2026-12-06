import { describe, expect, it } from "vitest";

import { getPosterDesignImageDetails } from "@application/files/getPosterDesignImageDetails";
import { PosterDesignImageRules } from "@domain/campaign/design/PosterDesignImageRules";

import { A4_SIZE, designUpload, makePdf } from "../support/pdfs";

describe("getPosterDesignImageDetails", () => {
  it("reads a PDF's page count, page size and /Rotate", async () => {
    expect(
      await getPosterDesignImageDetails(designUpload(await makePdf())),
    ).toEqual({
      type: PosterDesignImageRules.PDF_TYPE,
      size: expect.any(Number),
      pageCount: 1,
      pageSize: PosterDesignImageRules.A4,
      pageRotation: 0,
    });
  });

  it("reads only the page count of a PDF with no pages", async () => {
    const details = await getPosterDesignImageDetails(
      designUpload(await makePdf(0)),
    );

    expect(details).toEqual({
      type: PosterDesignImageRules.PDF_TYPE,
      size: expect.any(Number),
      pageCount: 0,
    });
  });

  it.each([
    [-90, 270],
    [-270, 90],
    [360, 0],
    [450, 90],
  ])("gives a /Rotate of %s as %s degrees", async (angle, rotation) => {
    const details = await getPosterDesignImageDetails(
      designUpload(await makePdf(1, A4_SIZE, { rotation: angle })),
    );

    expect(details.pageRotation).toBe(rotation);
  });

  it("reads only the first bytes of a file it won't parse", async () => {
    // A PDF over the size limit, which fails if read in full.
    class HeaderOnlyFile extends Blob {
      override arrayBuffer(): Promise<ArrayBuffer> {
        return Promise.reject(new Error("Read the whole file"));
      }
    }
    const size = PosterDesignImageRules.MAX_SIZE_BYTES + 1;
    const file = new HeaderOnlyFile(["%PDF-1.7", "x".repeat(size - 8)]);

    expect(await getPosterDesignImageDetails(file)).toEqual({
      type: PosterDesignImageRules.PDF_TYPE,
      size,
    });
  });
});
