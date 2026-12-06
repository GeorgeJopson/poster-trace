import { APIError } from "better-auth/api";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import type { BetterAuth } from "@infrastructure/auth/betterAuth";
import type { Db } from "@infrastructure/db/client";

import { setUpTestDb } from "../../support/pglite";

/**
 * Better Auth runs for real, on PGlite. Only what reaches outside the
 * process is faked: the email sender, and Next's `after`, which here
 * collects the tasks it would keep running after the response.
 */
const fakes = vi.hoisted(() => ({
  db: undefined as Db | undefined,
  afterResponse: [] as (() => Promise<unknown>)[],
  sendPasswordResetEmail: vi.fn(),
}));

vi.mock("@infrastructure/db/client", () => ({ getDb: () => fakes.db }));
vi.mock("next/server", () => ({
  after: (task: () => Promise<unknown>) => fakes.afterResponse.push(task),
}));
vi.mock("@infrastructure/email", () => ({
  sendPasswordResetEmail: fakes.sendPasswordResetEmail,
}));

const testDb = setUpTestDb();
let auth: BetterAuth;

const PRODUCTION_URL = "https://www.postertrace.app";
const PREVIEW_URL = "https://deploy-preview-1--poster-trace.netlify.app";

/**
 * Imports `auth` afresh in a Netlify context. The module reads its URLs and
 * builds `auth` when imported.
 */
async function loadAuth(
  netlifyContext = "",
  deployPrimeUrl = "",
): Promise<BetterAuth> {
  vi.resetModules();
  vi.stubEnv("BETTER_AUTH_URL", PRODUCTION_URL);
  vi.stubEnv("BETTER_AUTH_SECRET", "a-test-secret-at-least-32-characters");
  vi.stubEnv("NETLIFY_CONTEXT", netlifyContext);
  vi.stubEnv("NETLIFY_DEPLOY_PRIME_URL", deployPrimeUrl);
  return (await import("@infrastructure/auth/betterAuth")).auth;
}

beforeAll(async () => {
  fakes.db = testDb.db;
  auth = await loadAuth();
});

afterAll(() => {
  vi.unstubAllEnvs();
});

beforeEach(async () => {
  vi.stubEnv("RESEND_KEY", "re_test");
  fakes.afterResponse = [];
  fakes.sendPasswordResetEmail.mockReset();
  await auth.api.signUpEmail({
    body: { name: "Alice", email: "alice@example.com", password: "password" },
  });
});

async function requestPasswordReset(email: string, from = auth) {
  await from.api.requestPasswordReset({
    body: { email, redirectTo: "/reset-password" },
  });
}

/** Runs what `after` was given, as Next would once the response is sent. */
async function finishAfterResponse() {
  await Promise.all(fakes.afterResponse.map((task) => task()));
}

describe("password reset", () => {
  it("emails the user a reset link after the response", async () => {
    await requestPasswordReset("alice@example.com");
    await finishAfterResponse();

    expect(fakes.afterResponse).toHaveLength(1);
    expect(fakes.sendPasswordResetEmail).toHaveBeenCalledWith({
      to: "alice@example.com",
      name: "Alice",
      url: expect.stringContaining(
        `${PRODUCTION_URL}/api/auth/reset-password/`,
      ),
    });
  });

  it("emails an account at most once in the cooldown", async () => {
    await requestPasswordReset("alice@example.com");
    await requestPasswordReset("alice@example.com");
    await finishAfterResponse();

    expect(fakes.sendPasswordResetEmail).toHaveBeenCalledOnce();
  });

  it.each(["alice@example.com", "nobody@example.com"])(
    "refuses a reset for %s when emails can't be sent",
    async (email) => {
      vi.stubEnv("RESEND_KEY", "");

      const request = requestPasswordReset(email);

      await expect(request).rejects.toBeInstanceOf(APIError);
      await expect(request).rejects.toMatchObject({
        status: "SERVICE_UNAVAILABLE",
        message:
          "Password reset emails aren't available right now. Please try again later.",
      });
      await finishAfterResponse();
      expect(fakes.sendPasswordResetEmail).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["a deploy preview", "deploy-preview", PREVIEW_URL, PREVIEW_URL],
    ["a branch deploy", "branch-deploy", PREVIEW_URL, PREVIEW_URL],
    ["production", "production", PREVIEW_URL, PRODUCTION_URL],
    ["a deploy preview without its URL", "deploy-preview", "", PRODUCTION_URL],
  ])(
    "links to the right URL in %s",
    async (_, context, deployPrimeUrl, expectedUrl) => {
      const contextAuth = await loadAuth(context, deployPrimeUrl);

      await requestPasswordReset("alice@example.com", contextAuth);
      await finishAfterResponse();

      expect(fakes.sendPasswordResetEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          url: expect.stringContaining(
            `${expectedUrl}/api/auth/reset-password/`,
          ),
        }),
      );
    },
  );
});
