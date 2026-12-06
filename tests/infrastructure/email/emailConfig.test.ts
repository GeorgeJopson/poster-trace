import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The sender is read when the module loads, so each test sets the
// environment and then imports it afresh.
beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("RESEND_KEY", "re_test");
  vi.stubEnv("EMAIL_FROM", "Poster Trace <hello@postertrace.app>");
  vi.stubEnv("NODE_ENV", "production");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

async function getEmailConfig() {
  return (await import("@infrastructure/email/emailConfig")).getEmailConfig();
}

describe("getEmailConfig", () => {
  it("gives the Resend key and the sender", async () => {
    expect(await getEmailConfig()).toEqual({
      error: null,
      apiKey: "re_test",
      from: "Poster Trace <hello@postertrace.app>",
    });
  });

  it("is an error without a Resend key", async () => {
    vi.stubEnv("RESEND_KEY", "");

    expect(await getEmailConfig()).toEqual({ error: "RESEND_KEY isn't set" });
  });

  it("is an error in production without a sender", async () => {
    vi.stubEnv("EMAIL_FROM", "");

    expect(await getEmailConfig()).toEqual({ error: "EMAIL_FROM isn't set" });
  });

  it.each(["development", "test"])(
    "falls back to Resend's test sender in %s",
    async (nodeEnv) => {
      vi.stubEnv("EMAIL_FROM", "");
      vi.stubEnv("NODE_ENV", nodeEnv);

      expect(await getEmailConfig()).toMatchObject({
        error: null,
        from: "Poster Trace <onboarding@resend.dev>",
      });
    },
  );
});
