import NumberBadge from "@/components/NumberBadge";

import styles from "./Step.module.css";

export interface StepDetails {
  title: string;
  text: string;
}

/** One step, numbered. The badge is hidden from screen readers, which
 *  announce the list's own numbering instead. */
export default function Step({
  number,
  step,
}: {
  number: number;
  step: StepDetails;
}) {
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
