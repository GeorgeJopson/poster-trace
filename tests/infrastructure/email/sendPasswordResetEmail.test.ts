import { render } from "@react-email/render";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Stands in for Resend, which returns its errors rather than throwing. */
const fakeResend = vi.hoisted(() => ({
  apiKeys: [] as string[],
  send: vi.fn(),
}));

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: fakeResend.send };
    constructor(apiKey: string) {
      fakeResend.apiKeys.push(apiKey);
    }
  },
}));

// The Resend client is kept once made, so each test imports the module
// afresh.
beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("RESEND_KEY", "re_test");
  vi.stubEnv("EMAIL_FROM", "Poster Trace <hello@postertrace.app>");
  fakeResend.apiKeys = [];
  fakeResend.send.mockReset();
  fakeResend.send.mockResolvedValue({ data: { id: "email-1" }, error: null });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const email = {
  to: "alice@example.com",
  name: "Alice",
  url: "https://www.postertrace.app/reset-password/token",
};

async function sendPasswordResetEmail(input: typeof email) {
  const sender = await import("@infrastructure/email");
  return sender.sendPasswordResetEmail(input);
}

describe("sendPasswordResetEmail", () => {
  it("sends the reset link to the user with Resend", async () => {
    await sendPasswordResetEmail(email);

    expect(fakeResend.apiKeys).toEqual(["re_test"]);
    expect(fakeResend.send).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "Poster Trace <hello@postertrace.app>",
        to: "alice@example.com",
        subject: "Reset your Poster Trace password",
      }),
    );
    const { react } = fakeResend.send.mock.calls[0][0] as {
      react: ReactElement;
    };
    const html = await render(react);
    expect(html).toContain("Alice");
    expect(html).toContain(email.url);
  });

  it("makes one Resend client for every email", async () => {
    const sender = await import("@infrastructure/email");

    await sender.sendPasswordResetEmail(email);
    await sender.sendPasswordResetEmail(email);

    expect(fakeResend.apiKeys).toHaveLength(1);
    expect(fakeResend.send).toHaveBeenCalledTimes(2);
  });

  it("throws when Resend can't send the email", async () => {
    fakeResend.send.mockResolvedValue({
      data: null,
      error: { name: "validation_error", message: "Invalid `to` field" },
    });

    await expect(sendPasswordResetEmail(email)).rejects.toThrow(
      "Failed to send password reset email: Invalid `to` field",
    );
  });

  it("throws without sending when email isn't configured", async () => {
    vi.stubEnv("RESEND_KEY", "");

    await expect(sendPasswordResetEmail(email)).rejects.toThrow(
      "Can't send password reset email: RESEND_KEY isn't set",
    );
    expect(fakeResend.send).not.toHaveBeenCalled();
  });
});
