import { defineConfig, devices } from "@playwright/test";

// End-to-end tests run against `netlify dev`, which provides the local
// database and Blobs store. Run them with `npm run test:e2e`
// (scripts/test-e2e.sh), which resets this checkout's local database and
// picks free ports for this run, so several checkouts can run the tests at
// once. Run directly with `npx playwright test`, they use 3000 and 3001.
//
// Each test signs up its own user, so tests don't depend on the seed data or
// on each other.
const port = process.env.E2E_PORT ?? "3000";
const targetPort = process.env.E2E_TARGET_PORT ?? "3001";
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  // `next dev` compiles each route on its first request, which can be slow.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 2,
  reporter: "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // The ports override `[dev]` in netlify.toml. Better Auth only accepts
    // requests from BETTER_AUTH_URL's origin, and .env sets it to port 3000,
    // so point it (and POSTER_TRACE_URL) at this run's port. Variables from
    // the shell take precedence over .env in both `netlify dev` and Next.js.
    command:
      `BETTER_AUTH_URL=${baseURL} POSTER_TRACE_URL=${baseURL} ` +
      `bash scripts/netlify.sh dev --port ${port} --target-port ${targetPort} ` +
      `--command "next dev --port ${targetPort}"`,
    url: baseURL,
    // Always start a fresh server: one already listening on this port could
    // belong to another checkout, with different code and another database.
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
