import type { ComponentProps } from "react";

import styles from "./NumberBadge.module.css";

type NumberBadgeProps = Omit<
  ComponentProps<"span">,
  "children" | "className"
> & {
  children: number;
};

/** A number in a small green circle, such as a step's place in a list. */
export default function NumberBadge(props: NumberBadgeProps) {
  return <span className={styles.badge} {...props} />;
}
