import { eq } from "drizzle-orm";

import { Campaign } from "@domain/campaign/Campaign";
import type { CampaignId } from "@domain/campaign/CampaignId";
import { CampaignTarget } from "@domain/campaign/CampaignTarget";
import type { PosterDesignId } from "@domain/campaign/design/PosterDesignId";
import { PosterDesignImage } from "@domain/campaign/design/PosterDesignImage";
import { QrPlacement } from "@domain/campaign/design/QrPlacement";
import type { UserId } from "@domain/user/UserId";
import type { PosterId } from "@domain/poster/PosterId";
import type { Db } from "@infrastructure/db/client";
import { campaign, scan, user } from "@infrastructure/db/schema";
import { DrizzleCampaignRepository } from "@infrastructure/repositories/DrizzleCampaignRepository";

import { FakeBlobStore } from "./FakeBlobStore";
import { A4_PDF_DETAILS } from "./pdfs";

// Writes for test set-up that the app has no write path for, or that it
// stamps with the database's own clock. Shared by the service tests (on
// PGlite) and the database tests (on Postgres).

/** Deletes every user, which cascades to all of their data. */
export async function clearDatabase(db: Db) {
  await db.delete(user);
}

export async function insertUser(
  db: Db,
  id: string,
  { name = `User ${id}`, email = `${id}@example.com` } = {},
) {
  await db.insert(user).values({ id, name, email });
}

/**
 * Deletes the user, which cascades to all of their data, as Better Auth does
 * when an account is deleted.
 */
export async function deleteUser(db: Db, id: string) {
  await db.delete(user).where(eq(user.id, id));
}

/**
 * Records a scan of the poster at each of `scannedAt`. Only the scan-redirect
 * edge function records scans, so there's no app write path to use.
 */
export async function insertScans(
  db: Db,
  posterId: PosterId,
  ...scannedAt: Date[]
) {
  if (scannedAt.length === 0) return;
  await db.insert(scan).values(
    scannedAt.map((at) => ({
      id: crypto.randomUUID(),
      posterId,
      scannedAt: at,
    })),
  );
}

/**
 * Sets when the campaign was created. The database stamps it with its own
 * now(), which fake timers can't change.
 */
export async function setCampaignCreatedAt(
  db: Db,
  campaignId: CampaignId,
  createdAt: Date,
) {
  await db
    .update(campaign)
    .set({ createdAt })
    .where(eq(campaign.id, campaignId));
}

/** Stores a campaign of the owner's with one design, returning its id. */
export async function insertDesign(
  db: Db,
  owner: UserId,
): Promise<PosterDesignId> {
  const storedCampaign = Campaign.create(
    owner,
    "Campaign",
    CampaignTarget.create("https://example.com/"),
  );
  const design = storedCampaign.addDesign(
    QrPlacement.create({ x: 10, y: 10, size: 20, rotation: 0 }),
    PosterDesignImage.create(new Blob(["pdf"]), A4_PDF_DETAILS),
  );
  await new DrizzleCampaignRepository(db, new FakeBlobStore()).save(
    storedCampaign,
  );
  return design.id;
}
