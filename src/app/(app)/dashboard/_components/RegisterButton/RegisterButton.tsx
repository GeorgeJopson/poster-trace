"use client";
// "Register a poster", in the shared dashed button style. On hover or focus
// it lifts and its Feather icon wobbles, both on springs. The hover is
// tracked on a still wrapper so the lift can't flicker it.
import { animated } from "@react-spring/web";
import Image from "next/image";

import AnimatedLink from "@/components/AnimatedLink";
import DashedButton from "@/components/DashedButton";
import { icons } from "@/imageDetails";
import { routeNames } from "@/routeNames";
import { useHover, useLift, useWobble } from "@/utils/springs";

import styles from "./RegisterButton.module.css";

export default function RegisterButton() {
  const [active, handlers] = useHover();
  const lift = useLift(active);
  const wobble = useWobble(active, -12);

  return (
    <div className={styles.hoverArea} {...handlers}>
      <DashedButton
        as={AnimatedLink}
        href={routeNames.register}
        style={lift}
        className={styles.register}
      >
        <animated.span style={wobble} className={styles.icon}>
          <Image
            src={icons.camera.src}
            alt=""
            width={40}
            height={40}
            aria-hidden
          />
        </animated.span>
        <span className={styles.registerText}>Register a poster</span>
      </DashedButton>
    </div>
  );
}
