"use client";
import { animated } from "@react-spring/web";
import Image from "next/image";

import { useWobble } from "@/utils/springs";

import styles from "./WobblingIcon.module.css";

export interface WobblingIconDetails {
  src: string;
  size: number;
  degrees: number;
}

/** A decorative icon that wobbles round by `degrees` while `active`. */
export default function WobblingIcon({
  icon: { src, size, degrees },
  active,
}: {
  icon: WobblingIconDetails;
  active: boolean;
}) {
  const wobble = useWobble(active, degrees);
  return (
    <animated.span style={wobble} className={styles.icon}>
      <Image src={src} alt="" width={size} height={size} aria-hidden />
    </animated.span>
  );
}
