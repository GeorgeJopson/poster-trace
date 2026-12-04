import type { ComponentPropsWithRef, ElementType } from "react";

import styles from "./DashedButton.module.css";

type DashedButtonProps<T extends ElementType> = { as?: T } & Omit<
  ComponentPropsWithRef<T>,
  "as"
>;

/**
 * The dashed button style shared by every dashed control (a button by
 * default; pass `as` for a link or an animated element). Mostly white and a
 * little see-through, so it blends into white, grey and yellow alike. Any
 * lift is up to the caller (see useLift in utils/springs).
 */
export default function DashedButton<T extends ElementType = "button">({
  as,
  className,
  ...props
}: DashedButtonProps<T>) {
  const Component: ElementType = as ?? "button";
  return (
    <Component
      className={className ? `${styles.dashed} ${className}` : styles.dashed}
      {...props}
    />
  );
}
