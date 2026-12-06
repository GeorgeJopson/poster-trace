import Sticker from "@/components/Sticker";

import styles from "./HowItWorks.module.css";

const STEPS = [
  {
    title: "Create a campaign",
    text: "Choose the web page your posters' QR codes lead to.",
  },
  {
    title: "Make posters",
    text: "Add a poster design, then generate as many posters as you need.",
  },
  {
    title: "Put them up",
    text: "Scan each poster with the register page as you put it up to log where it is.",
  },
  {
    title: "Watch the scans",
    text: "See which posters get scanned, and where.",
  },
];

/** The steps of running a campaign, in order, under a sticker heading. */
export default function HowItWorks({ tilt }: { tilt: number }) {
  return (
    <section aria-labelledby="how-it-works">
      <Sticker as="h2" id="how-it-works" tilt={tilt} className={styles.heading}>
        How it works
      </Sticker>
      <ol className={styles.steps}>
        {STEPS.map((step, i) => (
          <li key={step.title} className={styles.step}>
            <span className={styles.badge} aria-hidden>
              {i + 1}
            </span>
            <div>
              <p className={styles.stepTitle}>{step.title}</p>
              <p className={styles.stepText}>{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
