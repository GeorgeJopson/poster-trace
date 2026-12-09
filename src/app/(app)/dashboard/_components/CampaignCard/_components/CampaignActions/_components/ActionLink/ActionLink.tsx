import Link from "next/link";

import styles from "./ActionLink.module.css";

/** One of a campaign card's actions: a link, or greyed-out text with a hint. */
export default function ActionLink({
  label,
  href,
  unavailableHint,
}: {
  label: string;
  href: string;
  /** Why the action isn't available yet; absent when it is. */
  unavailableHint?: string;
}) {
  if (unavailableHint) {
    return (
      <span className={styles.actionDisabled} title={unavailableHint}>
        {label}
      </span>
    );
  }
  return (
    <Link href={href} className={styles.action}>
      {label}
    </Link>
  );
}
