import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

const DB_TESTS = "tests/**/*.db.test.ts";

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
    // npm run test:coverage: the unit and db projects together, since the db
    // tests are what cover the repositories.
    coverage: {
      provider: "v8",
      include: [
        "{domain,application,infrastructure,clientApplication,di}/**/*.{ts,tsx}",
        "netlify/functions/**/*.{ts,mts}",
        "src/**/*.{ts,tsx}",
      ],
      exclude: [
        "netlify/database/migrations/**",
        "**/*.d.ts",
        // Its .references() and index callbacks only run under drizzle-kit.
        "infrastructure/db/schema.ts",
        // One call to Better Auth's createAuthClient(), with nothing of ours in it.
        "infrastructure/auth/authClient.ts",
      ],
      // Today's coverage, so it can't regress: raise these as gaps close
      // (#115). src/ (#122) has none until it's tested.
      thresholds: {
        "domain/**": {
          lines: 100,
          statements: 100,
          functions: 100,
          branches: 100,
        },
        "application/**": {
          lines: 100,
          statements: 100,
          functions: 100,
          branches: 100,
        },
        "clientApplication/**": {
          lines: 100,
          statements: 100,
          functions: 100,
          branches: 100,
        },
        "infrastructure/**": {
          lines: 100,
          statements: 100,
          functions: 100,
          branches: 100,
        },
        "netlify/functions/**": {
          lines: 100,
          statements: 100,
          functions: 100,
          branches: 100,
        },
        "di/**": {
          lines: 100,
          statements: 100,
          functions: 100,
          branches: 100,
        },
      },
    },
    projects: [
      {
        extends: true,
        test: {
          // npm test: everything that runs without a database. End-to-end
          // tests run with Playwright (npm run test:e2e).
          name: "unit",
          globalSetup: ["tests/support/pgliteSnapshot.ts"],
          // .claude/ holds Claude Code's worktrees, each a copy of the repo.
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
