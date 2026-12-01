import type { PosterDesignId } from "@domain/campaign/design/PosterDesignId";
import type { UserId } from "@domain/user/UserId";
import { getDb } from "@infrastructure/db/client";

import * as seeding from "../../support/seeding";

export const db = getDb();

/** Deletes every user, which cascades to all of their data. */
export async function clearDatabase() {
  await seeding.clearDatabase(db);
}

export async function insertUser(id: string) {
  await seeding.insertUser(db, id);
}

/** Stores a campaign of the owner's with one design, returning its id. */
export async function insertDesign(owner: UserId): Promise<PosterDesignId> {
  return seeding.insertDesign(db, owner);
}
