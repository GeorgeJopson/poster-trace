import { describe, expect, it } from "vitest";

import { AccountDeletionRefusedError } from "@application/errors/AccountDeletionRefusedError";
import { NotAuthenticatedError } from "@application/errors/NotAuthenticatedError";
import { UserId } from "@domain/user/UserId";

import { setUpServices } from "./serviceFixture";

const fixture = setUpServices();

/** Gives the signed-in user a campaign with `count` designs. */
async function addDesigns(count: number) {
  const campaignId = await fixture.addCampaign();
  for (let i = 0; i < count; i++) await fixture.addDesign(campaignId);
}

describe("getCurrentUser", () => {
  it("returns the signed-in user's name and email", async () => {
    expect(await fixture.accountService.getCurrentUser()).toEqual({
      name: "Alice",
      email: "alice@example.com",
    });
  });

  it("throws if the user is missing", async () => {
    fixture.sessions.signInAs("ghost");
    await expect(fixture.accountService.getCurrentUser()).rejects.toThrow(
      "User not found",
    );
  });
});

describe("requireCurrentUserId", () => {
  it("passes when signed in", async () => {
    await expect(
      fixture.accountService.requireCurrentUserId(),
    ).resolves.toBeUndefined();
  });
});

describe("deleteAccount", () => {
  it("deletes the account and leaves its images for the clean-up job", async () => {
    await addDesigns(2);

    await fixture.accountService.deleteAccount();

    expect(fixture.accountGateway.deleteCount).toBe(1);
    expect(
      await fixture.campaigns.findAllByOwner(UserId.from("alice")),
    ).toEqual([]);
    // Images nothing points to are deleted later (ADR-0013).
    expect(fixture.designImages.blobs.size).toBe(2);
  });

  it("keeps the account if the delete is refused", async () => {
    await addDesigns(2);
    fixture.accountGateway.refusal =
      "Session expired. Re-authenticate to perform this action.";

    await expect(fixture.accountService.deleteAccount()).rejects.toThrow(
      new AccountDeletionRefusedError(fixture.accountGateway.refusal),
    );
    expect(
      await fixture.campaigns.findAllByOwner(UserId.from("alice")),
    ).toHaveLength(1);
  });
});

describe("when signed out", () => {
  it("throws NotAuthenticatedError from every use case", async () => {
    const service = fixture.accountService;
    fixture.sessions.signOut();
    await expect(service.getCurrentUser()).rejects.toThrow(
      NotAuthenticatedError,
    );
    await expect(service.requireCurrentUserId()).rejects.toThrow(
      NotAuthenticatedError,
    );
    await expect(service.deleteAccount()).rejects.toThrow(
      NotAuthenticatedError,
    );
    expect(fixture.accountGateway.deleteCount).toBe(0);
  });
});
