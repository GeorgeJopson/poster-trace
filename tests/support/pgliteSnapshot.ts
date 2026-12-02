import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import type { TestProject } from "vitest/node";

import { applyMigrations } from "./migrations";

declare module "vitest" {
  export interface ProvidedContext {
    /** A PGlite data directory with every migration applied, as a tarball. */
    pgliteSnapshotPath: string;
  }
}

/**
 * Global setup for the unit tests: makes a PGlite database, applies every
 * migration and saves its data directory once, so each service test file
 * loads that snapshot (see `setUpTestDb`) rather than paying for a fresh
 * `initdb` and the migrations. A fresh PGlite takes most of a second, and
 * the mutation tests rerun the service test files once per mutant.
 */
export default async function setup(project: TestProject) {
  const client = new PGlite();
  let snapshot: Blob;
  try {
    await applyMigrations((statement) => client.exec(statement));
    snapshot = await client.dumpDataDir("none");
  } finally {
    await client.close();
  }

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "poster-trace-pglite-"));
  const snapshotPath = path.join(dir, "snapshot.tar");
  await fs.writeFile(snapshotPath, Buffer.from(await snapshot.arrayBuffer()));
  project.provide("pgliteSnapshotPath", snapshotPath);

  return async () => {
    await fs.rm(dir, { recursive: true, force: true });
  };
}
