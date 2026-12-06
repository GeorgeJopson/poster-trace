import { describe, expect, it } from "vitest";

import { AccountDeletionRefusedError } from "@application/errors/AccountDeletionRefusedError";
import { NotAuthenticatedError } from "@application/errors/NotAuthenticatedError";
import { ScanTargetCopyError } from "@application/errors/ScanTargetCopyError";

describe.each([
  ["NotAuthenticatedError", () => new NotAuthenticatedError()],
  ["AccountDeletionRefusedError", () => new AccountDeletionRefusedError("No")],
  ["ScanTargetCopyError", () => new ScanTargetCopyError()],
])("%s", (name, create) => {
  it("is named after its class, for logs", () => {
    expect(create().name).toBe(name);
  });
});

describe("NotAuthenticatedError", () => {
  it("says no one is signed in", () => {
    expect(new NotAuthenticatedError().message).toBe("Not signed in");
  });
});
