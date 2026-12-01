import type { CampaignFieldsInput } from "@application/dto/inputs";

// What test campaigns and designs are made with unless a test says otherwise.
// Shared by the service tests (on PGlite) and the database tests (on Postgres).

/** The fields a test campaign is created with. */
export const CAMPAIGN_FIELDS: CampaignFieldsInput = {
  name: "Campaign",
  target: "https://example.com/",
};

/** Where a test design places its QR code. */
export const QR_PLACEMENT = { x: 10, y: 20, size: 15, rotation: 45 };
