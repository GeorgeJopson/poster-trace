import type { ComponentPropsWithRef, ElementType } from "react";

import styles from "./Sticker.module.css";

type StickerProps<T extends ElementType> = {
  as?: T;
  size?: "regular" | "small";
} & Omit<ComponentPropsWithRef<T>, "as">;

/** A yellow Bungee label, tilted like a sticker slapped on a poster. Each
 *  one picks its own tilt in CSS. */
export default function Sticker<T extends ElementType = "span">({
  as,
  size = "regular",
  className,
  ...props
}: StickerProps<T>) {
  const Component: ElementType = as ?? "span";
  const classes = [
    styles.sticker,
    size === "small" && styles.small,
    className,
  ].filter(Boolean);
  return <Component className={classes.join(" ")} {...props} />;
}
