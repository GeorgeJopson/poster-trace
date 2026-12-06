import { APIError } from "better-auth/api";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AccountDeletionRefusedError } from "@application/errors/AccountDeletionRefusedError";
import type { BetterAuth } from "@infrastructure/auth/betterAuth";
import { BetterAuthAccountGateway } from "@infrastructure/auth/BetterAuthAccountGateway";

const requestHeaders = new Headers({ cookie: "session=abc" });

vi.mock("next/headers", () => ({ headers: async () => requestHeaders }));

/** Stands in for Better Auth's server API. */
const deleteUser = vi.fn();
const auth = { api: { deleteUser } } as unknown as BetterAuth;

beforeEach(() => {
  deleteUser.mockReset();
});

describe("BetterAuthAccountGateway.deleteCurrentAccount", () => {
  it("asks Better Auth to delete the account of the request's session", async () => {
    await new BetterAuthAccountGateway(auth).deleteCurrentAccount();

    expect(deleteUser).toHaveBeenCalledWith({
      body: {},
      headers: requestHeaders,
    });
  });

  it("turns Better Auth's refusal into an error with its message", async () => {
    deleteUser.mockRejectedValue(
      new APIError("BAD_REQUEST", { message: "Session expired." }),
    );

    const deletion = new BetterAuthAccountGateway(auth).deleteCurrentAccount();

    await expect(deletion).rejects.toThrow(
      new AccountDeletionRefusedError("Session expired."),
    );
    await expect(deletion).rejects.toBeInstanceOf(AccountDeletionRefusedError);
  });

  it("passes on any other error", async () => {
    const failure = new Error("Connection lost");
    deleteUser.mockRejectedValue(failure);

    await expect(
      new BetterAuthAccountGateway(auth).deleteCurrentAccount(),
    ).rejects.toBe(failure);
  });
});
