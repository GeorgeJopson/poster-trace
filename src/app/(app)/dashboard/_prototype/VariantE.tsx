// PROTOTYPE — Variant E: campaigns (poster previews, per-campaign actions)
// beside an "I'm putting posters up" panel. `fan` tries three ways to align
// the poster previews:
//   left:      previews from the left, "+" straight after the last one
//   plusEnd:   previews from the left, "+" pinned to the area's right edge
//   plusStart: "+" pinned to the left, previews after it
import Link from "next/link";

import DesignPreview from "@/components/DesignPreview";
import { routeNames } from "@/routeNames";

import CreateCampaignDialog from "../_components/CreateCampaignDialog";
import EditCampaignDialog from "../campaign/[campaignId]/_components/EditCampaignDialog/EditCampaignDialog";
import RegisterPanel from "./RegisterPanel";
import styles from "./VariantE.module.css";
import type { VariantProps } from "./types";

export type FanAlignment = "left" | "plusEnd" | "plusStart";

export default function VariantE({
  campaigns,
  sampleScanUrl,
  fan,
}: VariantProps & { fan: FanAlignment }) {
  return (
    <div className={styles.wrapper}>
      <section aria-label="Your campaigns">
        <ul className={styles.list}>
          {campaigns.map((campaign) => {
            const designs = campaign.posterDesigns.slice(0, 3);
            const hasDesigns = designs.length > 0;
            const addThumb = (
              <Link
                href={routeNames.campaign(campaign.id)}
                className={`${styles.fanItem} ${styles.addThumb}`}
                aria-label={`Add a poster design to ${campaign.name}`}
                title="Add a poster design"
              >
                +
              </Link>
            );
            return (
              <li key={campaign.id} className={styles.card}>
                <div className={`${styles.fan} ${styles[fan]}`}>
                  {fan === "plusStart" && addThumb}
                  <div className={styles.previews}>
                    {designs.map((design) => (
                      <DesignPreview
                        key={design.id}
                        width={56}
                        height={79}
                        posterDesign={design}
                        scanUrl={sampleScanUrl}
                        aria-label=""
                        className={styles.fanItem}
                      />
                    ))}
                  </div>
                  {fan !== "plusStart" && addThumb}
                </div>

                <div className={styles.body}>
                  <div className={styles.nameRow}>
                    <Link
                      href={routeNames.campaign(campaign.id)}
                      className={styles.name}
                    >
                      {campaign.name}
                    </Link>
                    <EditCampaignDialog campaign={campaign} />
                  </div>
                  <p className={styles.target}>{campaign.target}</p>

                  <nav
                    className={styles.actions}
                    aria-label={`${campaign.name} actions`}
                  >
                    <Link
                      href={routeNames.campaign(campaign.id)}
                      className={styles.action}
                    >
                      Add design
                    </Link>
                    {hasDesigns ? (
                      <>
                        <Link
                          href={routeNames.campaign(campaign.id)}
                          className={styles.action}
                        >
                          Make posters
                        </Link>
                        <Link
                          href={routeNames.register}
                          className={styles.action}
                        >
                          Register
                        </Link>
                        <Link
                          href={routeNames.campaignAnalytics(campaign.id)}
                          className={styles.action}
                        >
                          Analytics
                        </Link>
                      </>
                    ) : (
                      <>
                        <span
                          className={styles.actionDisabled}
                          title="Add a poster design first"
                        >
                          Make posters
                        </span>
                        <span
                          className={styles.actionDisabled}
                          title="Make some posters first"
                        >
                          Register
                        </span>
                        <span
                          className={styles.actionDisabled}
                          title="No posters to scan yet"
                        >
                          Analytics
                        </span>
                      </>
                    )}
                  </nav>
                </div>
              </li>
            );
          })}

          <li>
            <CreateCampaignDialog
              trigger={
                <button
                  type="button"
                  className={`${styles.card} ${styles.newCard}`}
                >
                  <span className={styles.newIcon} aria-hidden />
                  <span className={styles.body}>
                    <span className={styles.name}>New poster campaign</span>
                    <span className={styles.target}>
                      Choose where your posters&apos; QR codes lead
                    </span>
                  </span>
                </button>
              }
            />
          </li>
        </ul>
      </section>

      <RegisterPanel />
    </div>
  );
}
