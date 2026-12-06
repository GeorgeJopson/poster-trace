import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import type { TestProject } from "vitest/node";

import { applyMigrations } from "./migrations";

declare module "vitest" {
  export interface ProvidedContext {
    pgliteSnapshotPath: string;
  }
}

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
