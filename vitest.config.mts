import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

const DB_TESTS = "tests/**/*.db.test.ts";

// Stryker (stryker.config.json) runs every project in this config, but the db
// project's global setup needs a database, so leave it out under Stryker.
const UNDER_STRYKER = Boolean(process.env.STRYKER_MUTATOR_WORKER);

export default defineConfig({
  resolve: {
    // Resolves @domain/*, @application/* etc. as in the app.
    tsconfigPaths: true,
    alias: {
      // Every application service imports "server-only", which throws when
      // imported outside Next.
      "server-only": fileURLToPath(
        new URL("./tests/emptyModule.ts", import.meta.url),
      ),
    },
  },
  test: {
    environment: "node",
    projects: [
      {
        extends: true,
        test: {
          // npm test: everything that runs without a database. End-to-end
          // tests run with Playwright (npm run test:e2e).
          name: "unit",
          // Migrates a PGlite database once for the service tests to load.
          globalSetup: ["tests/support/pgliteSnapshot.ts"],
          // .claude/ holds Claude Code's worktrees and .stryker-tmp/ Stryker's
          // sandboxes, each a copy of the repo.
          exclude: [
            ...configDefaults.exclude,
            ".claude/**",
            ".stryker-tmp/**",
            "tests/e2e/**",
            DB_TESTS,
          ],
        },
      },
      ...(UNDER_STRYKER
        ? []
        : [
            {
              extends: true,
              test: {
                // npm run test:db: against the Postgres in TEST_DATABASE_URL.
                name: "db",
                include: [DB_TESTS],
                globalSetup: ["tests/infrastructure/db/globalSetup.ts"],
                setupFiles: ["tests/infrastructure/db/setup.ts"],
                // The tests share one database.
                fileParallelism: false,
              },
            },
          ]),
    ],
  },
});
