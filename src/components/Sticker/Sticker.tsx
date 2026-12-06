import type { ComponentPropsWithRef, ElementType } from "react";

import styles from "./Sticker.module.css";

type StickerProps<T extends ElementType> = {
  as?: T;
  /** Rotation in degrees. Pick it on the server (see `randomStickerTilt`)
   *  so the client renders the same tilt. */
  tilt: number;
  size?: "regular" | "small";
} & Omit<ComponentPropsWithRef<T>, "as">;

/** A yellow Bungee label, tilted like a sticker slapped on a poster. */
export default function Sticker<T extends ElementType = "span">({
  as,
  tilt,
  size = "regular",
  className,
  style,
  ...props
}: StickerProps<T>) {
  const Component: ElementType = as ?? "span";
  const classes = [
    styles.sticker,
    size === "small" && styles.small,
    className,
  ].filter(Boolean);
  return (
    <Component
      className={classes.join(" ")}
      style={{ ...style, rotate: `${tilt}deg` }}
      {...props}
    />
  );
}

/** A tilt between 1° and 3.5° either way, so a sticker never sits dead
 *  straight. Call it on the server, once per request, and pass the result
 *  down as `tilt`, so the client doesn't render a different one. */
export function randomStickerTilt() {
  const size = 1 + Math.random() * 2.5;
  return Math.random() < 0.5 ? -size : size;
}
