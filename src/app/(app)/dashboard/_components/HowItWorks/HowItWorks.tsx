import NumberBadge from "@/components/NumberBadge";
import Sticker from "@/components/Sticker";

import styles from "./HowItWorks.module.css";

interface StepDetails {
  title: string;
  text: string;
}

const STEPS: StepDetails[] = [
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

/** One step, numbered. The badge is hidden from screen readers, which
 *  announce the list's own numbering instead. */
function Step({ number, step }: { number: number; step: StepDetails }) {
  return (
    <li className={styles.step}>
      <NumberBadge aria-hidden>{number}</NumberBadge>
      <div>
        <p className={styles.stepTitle}>{step.title}</p>
        <p className={styles.stepText}>{step.text}</p>
      </div>
    </li>
  );
}

/** The steps of running a campaign, in order, under a sticker heading. */
export default function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works">
      <Sticker as="h2" id="how-it-works" className={styles.heading}>
        How it works
      </Sticker>
      <ol className={styles.steps}>
        {STEPS.map((step, i) => (
          <Step key={step.title} number={i + 1} step={step} />
        ))}
      </ol>
    </section>
  );
}
