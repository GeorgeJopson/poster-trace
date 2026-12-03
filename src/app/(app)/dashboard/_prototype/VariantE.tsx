// PROTOTYPE — Variant H3, the working design: a "How it works" sticker over
// the steps, then two columns split by role: organisers' campaigns (poster
// previews, per-campaign actions) and a full-height panel for people putting
// posters up.
import Link from "next/link";

import DesignPreview from "@/components/DesignPreview";
import { routeNames } from "@/routeNames";

import CreateCampaignDialog from "../_components/CreateCampaignDialog";
import EditCampaignDialog from "../campaign/[campaignId]/_components/EditCampaignDialog/EditCampaignDialog";
import dashed from "./DashedButton.module.css";
import sticker from "./Sticker.module.css";
import styles from "./VariantE.module.css";
import RegisterPanel from "./RegisterPanel";
import type { VariantProps } from "./types";

const STEPS = [
  {
    n: 1,
    title: "Create a campaign",
    text: "Choose the web page your posters' QR codes lead to.",
  },
  {
    n: 2,
    title: "Make posters",
    text: "Add a poster design, then print as many posters as you need.",
  },
  {
    n: 3,
    title: "Put them up",
    text: "Scan each poster as you put it up to log where it is.",
  },
  {
    n: 4,
    title: "Watch the scans",
    text: "See which posters get scanned, and where.",
  },
];

export default function VariantE({ campaigns, sampleScanUrl }: VariantProps) {
  return (
    <div className={styles.wrapper}>
      <section aria-labelledby="how-it-works">
        <h2
          id="how-it-works"
          className={`${sticker.sticker} ${styles.labelSticker}`}
        >
          How it works
        </h2>
        <ol className={styles.steps}>
          {STEPS.map((step) => (
            <li key={step.n} className={styles.step}>
              <span className={styles.badge} aria-hidden>
                {step.n}
              </span>
              <div>
                <p className={styles.stepTitle}>{step.title}</p>
                <p className={styles.stepText}>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className={styles.twoColumns}>
        <section aria-label="Your campaigns">
          <ul className={styles.list}>
            {campaigns.map((campaign) => {
              const designs = campaign.posterDesigns.slice(0, 3);
              const hasDesigns = designs.length > 0;
              return (
                <li key={campaign.id} className={styles.card}>
                  <div className={styles.fan}>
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
                    <Link
                      href={routeNames.campaign(campaign.id)}
                      className={`${styles.fanItem} ${styles.addThumb} ${dashed.dashed}`}
                      aria-label={`Add a poster design to ${campaign.name}`}
                      title="Add a poster design"
                    >
                      +
                    </Link>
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
                    className={`${styles.card} ${styles.newCard} ${dashed.dashed}`}
                  >
                    {/* Empty, so the title lines up with the campaign names. */}
                    <span className={styles.fan} aria-hidden />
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
    </div>
  );
}
