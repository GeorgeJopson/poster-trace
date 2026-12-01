import { beforeEach, describe, expect, it } from "vitest";

import type { RegistrationLocationInput } from "@application/dto/inputs";
import { AlreadyRegisteredError } from "@domain/poster/AlreadyRegisteredError";
import { Poster } from "@domain/poster/Poster";
import { PosterId } from "@domain/poster/PosterId";
import { NotFoundError } from "@domain/shared/NotFoundError";
import { ValidationError } from "@domain/shared/ValidationError";
import { UserId } from "@domain/user/UserId";
import { registration } from "@infrastructure/db/schema";

import { insertDesign } from "../support/seeding";
import { setUpServices } from "./serviceFixture";

const now = new Date("2026-11-09T12:00:00Z");
const location: RegistrationLocationInput = {
  latitude: 51.5,
  longitude: -0.12,
};

const fixture = setUpServices();

beforeEach(() => {
  fixture.now = now;
});

async function storedPoster() {
  const designId = await insertDesign(fixture.db, UserId.from("alice"));
  const [poster] = Poster.generate(designId, 1);
  await fixture.posters.save([poster]);
  return poster;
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
    const poster = await storedPoster();

    await fixture.registrationService.register(
      poster.id,
      "Gentle Swamp",
      location,
    );

    expect(await storedRegistration(poster.id)).toEqual({
      posterName: "Gentle Swamp",
      registeredAt: now,
      location,
    });
  });

  it("stores a registration without a location", async () => {
    const poster = await storedPoster();

    await fixture.registrationService.register(poster.id, "Gentle Swamp", null);

    expect(await storedRegistration(poster.id)).toMatchObject({
      location: null,
    });
  });

  it("rejects a second registration and keeps the first", async () => {
    const poster = await storedPoster();
    await fixture.registrationService.register(
      poster.id,
      "Gentle Swamp",
      location,
    );

    await expect(
      fixture.registrationService.register(poster.id, "Quiet Harbour", null),
    ).rejects.toThrow(AlreadyRegisteredError);
    expect(await storedRegistration(poster.id)).toMatchObject({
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
    ).rejects.toThrow(NotFoundError);
    // An unknown poster has no read path, so check the table itself.
    expect(await fixture.db.select().from(registration)).toEqual([]);
  });
});

describe("register's checks", () => {
  it("trims the poster name", async () => {
    const poster = await storedPoster();

    await fixture.registrationService.register(
      poster.id,
      "  Gentle Swamp \n",
      null,
    );

    expect(await storedRegistration(poster.id)).toMatchObject({
      posterName: "Gentle Swamp",
    });
  });

  it.each([
    ["a blank poster name", "   ", null],
    ["an invalid location", "Gentle Swamp", { ...location, latitude: 91 }],
  ])("rejects %s and stores nothing", async (_case, posterName, invalid) => {
    const poster = await storedPoster();

    await expect(
      fixture.registrationService.register(poster.id, posterName, invalid),
    ).rejects.toThrow(ValidationError);
    expect(await storedRegistration(poster.id)).toBeNull();
  });
});

describe("checkPoster", () => {
  it("says a stored poster nobody has registered is unregistered", async () => {
    const poster = await storedPoster();

    expect(await fixture.registrationService.checkPoster(poster.id)).toBe(
      "unregistered",
    );
  });

  it("says a poster someone has registered is registered", async () => {
    const poster = await storedPoster();
    await fixture.registrationService.register(
      poster.id,
      "Gentle Swamp",
      location,
    );

    expect(await fixture.registrationService.checkPoster(poster.id)).toBe(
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
