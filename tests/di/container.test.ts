import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The composition root's own test: tests of other layers never use di/.

/** Netlify Database and Blobs, faked to record any connection. */
const connect = vi.hoisted(() => vi.fn());
vi.mock("@netlify/database", () => ({ getDatabase: connect }));
vi.mock("@netlify/blobs", () => ({
  getStore: connect,
  getDeployStore: connect,
}));

const PRODUCTION_URL = "https://www.postertrace.app";
const PREVIEW_URL = "https://deploy-preview-1--poster-trace.netlify.app";
const SAMPLE_PATH = "/redirect/00000000-0000-0000-0000-000000000000";

let container: typeof import("@di/container");

// The container keeps each service for the life of the process, so each
// test imports it afresh.
beforeEach(async () => {
  vi.resetModules();
  connect.mockReset();
  vi.stubEnv("BETTER_AUTH_URL", PRODUCTION_URL);
  vi.stubEnv("BETTER_AUTH_SECRET", "a-test-secret-at-least-32-characters");
  vi.stubEnv("POSTER_TRACE_URL", PRODUCTION_URL);
  vi.stubEnv("NETLIFY_CONTEXT", "production");
  vi.stubEnv("NETLIFY_DEPLOY_PRIME_URL", PREVIEW_URL);
  container = await import("@di/container");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("the container", () => {
  it("builds each service once, without connecting to anything", () => {
    const getters = [
      container.getCampaignService,
      container.getPosterDesignService,
      container.getPosterService,
      container.getRegistrationService,
      container.getAnalyticsService,
      container.getAccountService,
    ];

    for (const get of getters) {
      expect(get()).toBe(get());
    }
    expect(connect).not.toHaveBeenCalled();
  });
});

describe("where QR codes point", () => {
  function sampleScanUrl() {
    return container.getPosterService().sampleScanUrl();
  }

  it("points at POSTER_TRACE_URL in production", () => {
    expect(sampleScanUrl()).toBe(`${PRODUCTION_URL}${SAMPLE_PATH}`);
  });

  it.each(["deploy-preview", "branch-deploy"])(
    "points back at the deploy itself on a %s, whose database has its posters",
    (context) => {
      vi.stubEnv("NETLIFY_CONTEXT", context);

      expect(sampleScanUrl()).toBe(`${PREVIEW_URL}${SAMPLE_PATH}`);
    },
  );

  it("falls back to POSTER_TRACE_URL on a deploy preview without its URL", () => {
    vi.stubEnv("NETLIFY_CONTEXT", "deploy-preview");
    vi.stubEnv("NETLIFY_DEPLOY_PRIME_URL", "");

    expect(sampleScanUrl()).toBe(`${PRODUCTION_URL}${SAMPLE_PATH}`);
  });

  it("fails if POSTER_TRACE_URL isn't set", () => {
    vi.stubEnv("POSTER_TRACE_URL", "");

    expect(sampleScanUrl).toThrow(
      "POSTER_TRACE_URL isn't set (see README.md).",
    );
  });
});
