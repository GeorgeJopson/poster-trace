import { afterEach, describe, expect, it, vi } from "vitest";

import type { RegistrationLocationInput } from "@application/dto/inputs";
import { RegistrationService } from "@application/services/RegistrationService";
import { AlreadyRegisteredError } from "@domain/poster/AlreadyRegisteredError";
import { PosterId } from "@domain/poster/PosterId";
import { NotFoundError } from "@domain/shared/NotFoundError";
import { ValidationError } from "@domain/shared/ValidationError";
import { registration } from "@infrastructure/db/schema";

import { setUpServices } from "./serviceFixture";

const location: RegistrationLocationInput = {
  latitude: 51.5,
  longitude: -0.12,
};

const fixture = setUpServices();

afterEach(() => {
  vi.useRealTimers();
});

/** Generates one unregistered poster, returning its id. */
async function addPoster() {
  const {
    campaignId,
    designIds: [designId],
  } = await fixture.addCampaignWithDesigns(1);
  const [posterId] = await fixture.addPosters(campaignId, designId, 1);
  return posterId;
}

/** The poster's stored registration as plain values, or null. */
async function storedRegistration(posterId: PosterId) {
  const stored = (await fixture.posters.findById(posterId))?.registration;
  if (!stored) return null;
  const { posterName, registeredAt, location } = stored;
  return {
    posterName: posterName.value,
    registeredAt,
    location: location && {
      latitude: location.latitude,
      longitude: location.longitude,
    },
  };
}

describe("register", () => {
  it("stores the poster name, location and the server's time", async () => {
    const posterId = await addPoster();

    await fixture.registrationService.register(
      posterId,
      "Gentle Swamp",
      location,
    );

    expect(await storedRegistration(posterId)).toEqual({
      posterName: "Gentle Swamp",
      registeredAt: fixture.now,
      location,
    });
  });

  it("times the registration by the system clock when given no clock", async () => {
    const posterId = await addPoster();
    const systemTime = new Date("2026-11-10T08:30:00.000Z");
    vi.useFakeTimers({ now: systemTime, toFake: ["Date"] });
    const service = new RegistrationService(fixture.posters);

    await service.register(posterId, "Gentle Swamp", null);

    expect(await storedRegistration(posterId)).toMatchObject({
      registeredAt: systemTime,
    });
  });

  it("stores a registration without a location", async () => {
    const posterId = await addPoster();

    await fixture.registrationService.register(posterId, "Gentle Swamp", null);

    expect(await storedRegistration(posterId)).toMatchObject({
      location: null,
    });
  });

  it("rejects a second registration and keeps the first", async () => {
    const posterId = await addPoster();
    await fixture.registrationService.register(
      posterId,
      "Gentle Swamp",
      location,
    );

    await expect(
      fixture.registrationService.register(posterId, "Quiet Harbour", null),
    ).rejects.toThrow(AlreadyRegisteredError);
    expect(await storedRegistration(posterId)).toMatchObject({
      posterName: "Gentle Swamp",
      location,
    });
  });

  it.each([
    ["an unknown poster id", () => PosterId.generate()],
    ["a non-UUID poster id", () => "not-a-uuid"],
  ])("throws NotFoundError for %s", async (_case, posterId) => {
    await expect(
      fixture.registrationService.register(posterId(), "Gentle Swamp", null),
    ).rejects.toThrow(new NotFoundError("Poster not found"));
    // An unknown poster has no read path, so check the table itself.
    expect(await fixture.db.select().from(registration)).toEqual([]);
  });
});

describe("register's checks", () => {
  it("trims the poster name", async () => {
    const posterId = await addPoster();

    await fixture.registrationService.register(
      posterId,
      "  Gentle Swamp \n",
      null,
    );

    expect(await storedRegistration(posterId)).toMatchObject({
      posterName: "Gentle Swamp",
    });
  });

  it.each([
    ["a blank poster name", "   ", null],
    ["an invalid location", "Gentle Swamp", { ...location, latitude: 91 }],
  ])("rejects %s and stores nothing", async (_case, posterName, invalid) => {
    const posterId = await addPoster();

    await expect(
      fixture.registrationService.register(posterId, posterName, invalid),
    ).rejects.toThrow(ValidationError);
    expect(await storedRegistration(posterId)).toBeNull();
  });
});

describe("checkPoster", () => {
  it("says a stored poster nobody has registered is unregistered", async () => {
    const posterId = await addPoster();

    expect(await fixture.registrationService.checkPoster(posterId)).toBe(
      "unregistered",
    );
  });

  it("says a poster someone has registered is registered", async () => {
    const posterId = await addPoster();
    await fixture.registrationService.register(
      posterId,
      "Gentle Swamp",
      location,
    );

    expect(await fixture.registrationService.checkPoster(posterId)).toBe(
      "registered",
    );
  });

  it.each([
    ["an unknown poster id", () => PosterId.generate()],
    ["a non-UUID poster id", () => "not-a-uuid"],
  ])("says %s is unknown", async (_case, posterId) => {
    expect(await fixture.registrationService.checkPoster(posterId())).toBe(
      "unknown",
    );
  });
});
