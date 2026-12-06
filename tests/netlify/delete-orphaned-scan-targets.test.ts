import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Db } from "@infrastructure/db/client";

import deleteOrphanedScanTargets from "../../netlify/functions/delete-orphaned-scan-targets.mjs";
import { PRODUCTION_STORE } from "../support/fakeScanTargetBlobs";
import { setUpTestDb } from "../support/pglite";

/** The database is PGlite, with no posters. Netlify Blobs is faked. */
const fakes = vi.hoisted(() => ({ db: undefined as Db | undefined }));
const blobs = await vi.hoisted(async () =>
  (await import("../support/fakeScanTargetBlobs")).fakeScanTargetBlobs(),
);

vi.mock("@infrastructure/db/client", () => ({ getDb: () => fakes.db }));
vi.mock("@netlify/blobs", () => blobs.module);

const DELETED_POSTER_ID = "6f1c2a4e-8b3d-4f7a-9c2e-1d5b7a9e3f40";

const testDb = setUpTestDb();

beforeEach(() => {
  fakes.db = testDb.db;
  blobs.reset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("deleting orphaned scan targets", () => {
  it("deletes production's copies of posters that don't exist, logging how many", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    blobs.stores.set(
      PRODUCTION_STORE,
      new Map([[DELETED_POSTER_ID, "https://example.com/"]]),
    );

    await deleteOrphanedScanTargets();

    expect(blobs.stores.get(PRODUCTION_STORE)?.size).toBe(0);
    expect(log).toHaveBeenCalledWith("Deleted 1 orphaned scan target copies");
  });
});
