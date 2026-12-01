import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, beforeEach } from "vitest";

import type { Db } from "@infrastructure/db/client";
import { relations } from "@infrastructure/db/relations";

import { applyMigrations } from "./migrations";
import { clearDatabase } from "./seeding";

/**
 * Gives the test file an in-process Postgres (PGlite) with every migration
 * applied, emptied before each test (ADR-0023). It's made once per file, as
 * migrating takes longer than a test. Call it before the file's own
 * `beforeEach`, which can then insert users into `testDb.db`.
 */
export function setUpTestDb(): { readonly db: Db } {
  let client: PGlite | undefined;
  let db: Db | undefined;

  beforeAll(async () => {
    client = new PGlite();
    await applyMigrations((statement) => client!.exec(statement));
    db = drizzle({ client, relations });
  });
  beforeEach(() => clearDatabase(db!));
  afterAll(() => client?.close());

  return {
    get db() {
      if (!db) throw new Error("The test database is made in beforeAll.");
      return db;
    },
  };
}
