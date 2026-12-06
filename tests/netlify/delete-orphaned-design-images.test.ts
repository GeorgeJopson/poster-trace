import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Db } from "@infrastructure/db/client";

import deleteOrphanedDesignImages from "../../netlify/functions/delete-orphaned-design-images.mjs";
import { setUpTestDb } from "../support/pglite";

/**
 * The database is PGlite, with no designs. Netlify Blobs is faked: each
 * store's blobs by name, with the upload time NetlifyBlobStore keeps in each
 * blob's metadata.
 */
const fakes = vi.hoisted(() => ({
  db: undefined as Db | undefined,
  stores: new Map<string, Map<string, { uploadedAt: string }>>(),
}));

vi.mock("@infrastructure/db/client", () => ({ getDb: () => fakes.db }));
vi.mock("@netlify/blobs", () => ({
  getStore: ({ name }: { name: string }) => {
    const blobs = () => fakes.stores.get(name) ?? new Map();
    return {
      async list() {
        return { blobs: [...blobs().keys()].map((key) => ({ key })) };
      },
      async getMetadata(key: string) {
        const metadata = blobs().get(key);
        return metadata ? { metadata } : null;
      },
      async delete(key: string) {
        blobs().delete(key);
      },
    };
  },
}));

const testDb = setUpTestDb();

beforeEach(() => {
  fakes.db = testDb.db;
  fakes.stores.clear();
  vi.stubEnv("NETLIFY_CONTEXT", "production");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("deleting orphaned design images", () => {
  it("deletes poster design images no design points to, logging how many", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    fakes.stores.set(
      "poster-designs",
      new Map([["orphan.pdf", { uploadedAt: "2026-01-01T00:00:00.000Z" }]]),
    );

    await deleteOrphanedDesignImages();

    expect(fakes.stores.get("poster-designs")?.size).toBe(0);
    expect(log).toHaveBeenCalledWith("Deleted 1 orphaned poster design images");
  });
});
