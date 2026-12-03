// PROTOTYPE — Variant RO, the working design: a "How it works" sticker over
// the steps, then two columns split by role: organisers' campaigns (poster
// previews, per-campaign actions) and a full-height panel for people putting
// posters up.
import CampaignItem from "./CampaignItem";
import NewCampaignCard from "./NewCampaignCard";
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

/** Each sticker's tilt in degrees, picked at random per page load. */
export type StickerTilts = { steps: number; panel: number; helpers: number };

/** Between 1° and 3.5° either way, so a sticker never sits dead straight. */
function randomTilt() {
  const size = 1 + Math.random() * 2.5;
  return Math.random() < 0.5 ? -size : size;
}

export default function VariantE({ campaigns, sampleScanUrl }: VariantProps) {
  // Server-side, so each request gets new tilts without a hydration
  // mismatch.
  const tilts: StickerTilts = {
    steps: randomTilt(),
    panel: randomTilt(),
    helpers: randomTilt(),
  };

  return (
    <div className={styles.wrapper}>
      <section aria-labelledby="how-it-works">
        <h2
          id="how-it-works"
          className={`${sticker.sticker} ${styles.labelSticker}`}
          style={{ rotate: `${tilts.steps}deg` }}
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
            {campaigns.map((campaign) => (
              <CampaignItem
                key={campaign.id}
                campaign={campaign}
                sampleScanUrl={sampleScanUrl}
              />
            ))}
            <NewCampaignCard />
          </ul>
        </section>
        <RegisterPanel tilts={tilts} />
      </div>
    </div>
  );
}
