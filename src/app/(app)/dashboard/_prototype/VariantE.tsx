// PROTOTYPE — Variant E: "How it works" steps across the top, then two
// columns split by role: organisers' campaigns (poster previews, per-campaign
// actions) and a panel for people putting posters up.
import Link from "next/link";

import DesignPreview from "@/components/DesignPreview";
import { routeNames } from "@/routeNames";

import CreateCampaignDialog from "../_components/CreateCampaignDialog";
import EditCampaignDialog from "../campaign/[campaignId]/_components/EditCampaignDialog/EditCampaignDialog";
import styles from "./VariantE.module.css";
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
        <h2 id="how-it-works" className={styles.sectionTitle}>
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
        <section aria-labelledby="organising">
          <h2 id="organising" className={styles.kicker}>
            I&apos;m organising
          </h2>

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
                      className={`${styles.fanItem} ${styles.addThumb}`}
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
                            Print posters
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
                            Print posters
                          </span>
                          <span
                            className={styles.actionDisabled}
                            title="Print some posters first"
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
                    <span className={styles.fan}>
                      <span className={`${styles.fanItem} ${styles.addThumb}`}>
                        +
                      </span>
                    </span>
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

        <section className={styles.helper} aria-labelledby="putting-up">
          <h2 id="putting-up" className={styles.kicker}>
            I&apos;m putting posters up
          </h2>
          <Link href={routeNames.register} className={styles.bigButton}>
            <span className={styles.bigIcon} aria-hidden>
              📷
            </span>
            Register a poster
          </Link>
          <p className={styles.helperText}>
            Scan the QR code on a poster you&apos;ve just put up to log where it
            is. Helpers don&apos;t need an account: send them this link.
          </p>
          <code className={styles.shareLink}>{routeNames.register}</code>
        </section>
      </div>
    </div>
  );
}
