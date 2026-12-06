import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Stands in for Netlify Database's serverless connection. Its HTTP client
 * behaves like @neondatabase/serverless 1.x: called as a function it
 * throws, as it only accepts tagged templates; `query` runs the statement.
 */
const fakeDatabase = vi.hoisted(() => {
  const query = vi.fn<(text: string, params: unknown[]) => Promise<unknown>>(
    async () => ({ rows: [{ answer: 42 }], fields: [] }),
  );
  const httpClient = Object.assign(
    () => {
      throw new Error(
        "This function can now be called only as a tagged-template function",
      );
    },
    { query },
  );
  return {
    query,
    getDatabase: vi.fn(() => ({ driver: "serverless", httpClient })),
  };
});

vi.mock("@netlify/database", () => ({
  getDatabase: fakeDatabase.getDatabase,
}));

// getDb() keeps its client on `global`, to survive hot reloads, so each test
// clears it and imports the module afresh.
beforeEach(() => {
  delete (global as { db?: unknown }).db;
  vi.resetModules();
  fakeDatabase.getDatabase.mockClear();
  fakeDatabase.query.mockClear();
});

// The returned client isn't awaited: `await` would read its `then`, which
// connects.
async function importGetDb() {
  return (await import("@infrastructure/db/client")).getDb;
}

describe("getDb", () => {
  it("gives the schema metadata without connecting", async () => {
    const db = (await importGetDb())();

    expect(Object.keys(db._.relations)).toContain("user");
    expect(fakeDatabase.getDatabase).not.toHaveBeenCalled();
  });

  it("sends queries to the serverless HTTP client's query function", async () => {
    const db = (await importGetDb())();

    const result = await db.execute(sql`select ${42} as answer`);

    expect(fakeDatabase.query).toHaveBeenCalledWith(
      "select $1 as answer",
      [42],
      expect.anything(),
    );
    expect(result).toMatchObject({ rows: [{ answer: 42 }] });
  });

  it("connects once, however often it's used", async () => {
    const db = (await importGetDb())();

    await db.execute(sql`select 1`);
    await db.execute(sql`select 1`);

    expect(fakeDatabase.getDatabase).toHaveBeenCalledOnce();
  });
});
