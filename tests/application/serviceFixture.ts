import { beforeEach } from "vitest";

import type {
  CampaignFieldsInput,
  CreatePosterDesignInput,
} from "@application/dto/inputs";
import { AccountService } from "@application/services/AccountService";
import { AnalyticsService } from "@application/services/AnalyticsService";
import { CampaignService } from "@application/services/CampaignService";
import { PosterDesignService } from "@application/services/PosterDesignService";
import { PosterService } from "@application/services/PosterService";
import { RegistrationService } from "@application/services/RegistrationService";
import { CampaignId } from "@domain/campaign/CampaignId";
import { PosterDesignId } from "@domain/campaign/design/PosterDesignId";
import type { Db } from "@infrastructure/db/client";
import { DrizzleCampaignPosterLookup } from "@infrastructure/repositories/DrizzleCampaignPosterLookup";
import { DrizzleCampaignRepository } from "@infrastructure/repositories/DrizzleCampaignRepository";
import { DrizzlePosterAnalyticsLookup } from "@infrastructure/repositories/DrizzlePosterAnalyticsLookup";
import { DrizzlePosterRepository } from "@infrastructure/repositories/DrizzlePosterRepository";
import { DrizzleUserRepository } from "@infrastructure/repositories/DrizzleUserRepository";

import { FakeBlobStore } from "../support/FakeBlobStore";
import { makePdf } from "../support/pdfs";
import { setUpTestDb } from "../support/pglite";
import { deleteUser, insertUser } from "../support/seeding";
import { FakeAccountGateway } from "./fakes/FakeAccountGateway";
import { FakeSessionProvider } from "./fakes/FakeSessionProvider";
import { InMemoryScanTargetCopy } from "./fakes/InMemoryScanTargetCopy";

export const BASE_URL = "https://www.postertrace.app";

/** The fields `addCampaign` creates a campaign with unless told otherwise. */
export const CAMPAIGN_FIELDS: CampaignFieldsInput = {
  name: "Campaign",
  target: "https://example.com/",
};

/** Where `addDesign` places the QR code unless told otherwise. */
export const QR_PLACEMENT = { x: 10, y: 20, size: 15, rotation: 45 };

/**
 * Every service, built on the real Drizzle repositories and lookups (on
 * PGlite) with only Better Auth and Netlify Blobs faked, made afresh before
 * each test. `alice` (signed in) and `bob` are stored users.
 */
export class ServiceFixture {
  /** The time the services read from their clock. Tests may change it. */
  now!: Date;

  sessions!: FakeSessionProvider;
  designImages!: FakeBlobStore;
  scanTargets!: InMemoryScanTargetCopy;
  accountGateway!: FakeAccountGateway;

  campaigns!: DrizzleCampaignRepository;
  posters!: DrizzlePosterRepository;
  campaignPosters!: DrizzleCampaignPosterLookup;
  posterAnalytics!: DrizzlePosterAnalyticsLookup;

  accountService!: AccountService;
  analyticsService!: AnalyticsService;
  campaignService!: CampaignService;
  posterDesignService!: PosterDesignService;
  posterService!: PosterService;
  registrationService!: RegistrationService;

  constructor(private readonly testDb: { readonly db: Db }) {}

  get db(): Db {
    return this.testDb.db;
  }

  /** Stores the users and builds everything again, on the emptied database. */
  async reset() {
    const { db } = this;
    await insertUser(db, "alice", { name: "Alice" });
    await insertUser(db, "bob", { name: "Bob" });
    const clock = () => this.now;
    this.now = new Date("2026-11-09T12:00:00.000Z");

    this.sessions = new FakeSessionProvider("alice");
    this.designImages = new FakeBlobStore();
    this.scanTargets = new InMemoryScanTargetCopy();
    // Better Auth deletes the user row, which cascades to all of their data.
    this.accountGateway = new FakeAccountGateway(async () => {
      const userId = await this.sessions.getCurrentUserId();
      if (userId) await deleteUser(db, userId);
    });

    this.campaigns = new DrizzleCampaignRepository(db, this.designImages);
    this.posters = new DrizzlePosterRepository(db);
    this.campaignPosters = new DrizzleCampaignPosterLookup(db);
    this.posterAnalytics = new DrizzlePosterAnalyticsLookup(db);

    this.accountService = new AccountService(
      this.sessions,
      new DrizzleUserRepository(db),
      this.accountGateway,
    );
    this.analyticsService = new AnalyticsService(
      this.sessions,
      this.campaigns,
      this.posterAnalytics,
      clock,
    );
    this.campaignService = new CampaignService(
      this.sessions,
      this.campaigns,
      this.campaignPosters,
      this.scanTargets,
    );
    this.posterDesignService = new PosterDesignService(
      this.sessions,
      this.campaigns,
    );
    this.posterService = new PosterService(
      this.sessions,
      this.campaigns,
      this.posters,
      this.scanTargets,
      BASE_URL,
    );
    this.registrationService = new RegistrationService(this.posters, clock);
  }

  /** Creates a campaign for the signed-in user, returning its id. */
  async addCampaign(fields = CAMPAIGN_FIELDS): Promise<CampaignId> {
    const { id } = await this.campaignService.createCampaign(fields);
    return CampaignId.from(id);
  }

  /**
   * Adds a design to the signed-in user's campaign, returning its id. Its
   * image is a one-page A4 PDF and its QR code is at `QR_PLACEMENT`, unless
   * `input` says otherwise.
   */
  async addDesign(
    campaignId: CampaignId,
    input: Partial<CreatePosterDesignInput> = {},
  ): Promise<PosterDesignId> {
    await this.posterDesignService.createPosterDesign(campaignId, {
      image: new Blob([await makePdf()], { type: "application/pdf" }),
      qrPlacement: QR_PLACEMENT,
      ...input,
    });
    const campaign = await this.campaignService.getMyCampaign(campaignId);
    return PosterDesignId.from(campaign!.posterDesigns.at(-1)!.id);
  }
}

/**
 * Gives the service test file a `ServiceFixture` on its own PGlite database
 * (ADR-0023), rebuilt before each test. Call it before the file's own
 * `beforeEach`, which then runs on the rebuilt fixture.
 */
export function setUpServices(): ServiceFixture {
  const fixture = new ServiceFixture(setUpTestDb());
  beforeEach(() => fixture.reset());
  return fixture;
}
