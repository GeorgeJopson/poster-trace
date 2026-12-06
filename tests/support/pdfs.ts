import { degrees, PDFDocument } from "pdf-lib";

import { PosterDesignImageRules } from "@domain/campaign/design/PosterDesignImageRules";

/** Portrait A4 in PDF points, as `[width, height]`. */
export const A4_SIZE: [number, number] = [
  PosterDesignImageRules.A4.width,
  PosterDesignImageRules.A4.height,
];

/**
 * A PDF with `pageCount` pages (which may be none) of `width` x `height`
 * points (portrait A4 by default), each with a square drawn on it (pdf-lib
 * can't embed a page with no content) and a /Rotate of `rotation` degrees.
 */
export async function makePdf(
  pageCount = 1,
  [width, height]: [number, number] = A4_SIZE,
  { rotation = 0 }: { rotation?: number } = {},
): Promise<Uint8Array<ArrayBuffer>> {
  const pdf = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    const page = pdf.addPage([width, height]);
    page.drawRectangle({ width: 10, height: 10 });
    page.setRotation(degrees(rotation));
  }
  // Without this, pdf-lib gives a PDF with no pages a blank one.
  return (await pdf.save({ addDefaultPage: false })) as Uint8Array<ArrayBuffer>;
}

/**
 * A valid one-page portrait A4 PDF, padded with spaces after its end to
 * exactly `size` bytes.
 */
export async function makePdfOfSize(
  size: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const pdf = await makePdf();
  const padded = new Uint8Array(size).fill(" ".charCodeAt(0));
  padded.set(pdf);
  return padded;
}

/** `content` uploaded as a poster design image, typed as a PDF unless `type` says otherwise. */
export function designUpload(
  content: BlobPart,
  type: string = PosterDesignImageRules.PDF_TYPE,
): Blob {
  return new Blob([content], { type });
}

/**
 * What `PosterDesignImage.create` is given for a valid design: a
 * one-page portrait A4 PDF. The bytes themselves aren't parsed there.
 */
export const A4_PDF_DETAILS = {
  type: PosterDesignImageRules.PDF_TYPE,
  pageCount: 1,
  pageSize: PosterDesignImageRules.A4,
  pageRotation: 0,
};
