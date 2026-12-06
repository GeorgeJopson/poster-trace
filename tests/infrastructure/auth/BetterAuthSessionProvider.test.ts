import { beforeEach, describe, expect, it, vi } from "vitest";

import { UserId } from "@domain/user/UserId";
import type { BetterAuth } from "@infrastructure/auth/betterAuth";
import { BetterAuthSessionProvider } from "@infrastructure/auth/BetterAuthSessionProvider";

const requestHeaders = new Headers({ cookie: "session=abc" });

vi.mock("next/headers", () => ({ headers: async () => requestHeaders }));

/** Stands in for Better Auth's server API. */
const getSession = vi.fn();
const auth = { api: { getSession } } as unknown as BetterAuth;

beforeEach(() => {
  getSession.mockReset();
});

describe("BetterAuthSessionProvider.getCurrentUserId", () => {
  it("returns the id of the user signed in to the request's session", async () => {
    getSession.mockResolvedValue({ user: { id: "alice" }, session: {} });

    const userId = await new BetterAuthSessionProvider(auth).getCurrentUserId();

    expect(userId).toEqual(UserId.from("alice"));
    expect(getSession).toHaveBeenCalledWith({ headers: requestHeaders });
  });

  it("returns null when the request has no session", async () => {
    getSession.mockResolvedValue(null);

    expect(
      await new BetterAuthSessionProvider(auth).getCurrentUserId(),
    ).toBeNull();
  });
});
