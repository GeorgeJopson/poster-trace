"use client";
// PROTOTYPE — "Register a poster" and "Share with helpers", in the shared
// dashed button style (DashedButton.module.css). On hover they lift and
// their Feather icons wobble, both on springs (springs.ts). The hover is
// tracked on a still wrapper so the lift can't flicker it.
import Image from "next/image";
import Link from "next/link";
import { animated } from "@react-spring/web";
import { useState } from "react";

import { icons } from "@/imageDetails";
import { routeNames } from "@/routeNames";

import dashed from "./DashedButton.module.css";
import styles from "./PanelButtons.module.css";
import { useHover, useLift, useWobble } from "./springs";

const AnimatedLink = animated(Link);

function useShare(): [boolean, () => Promise<void>] {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = `${window.location.origin}${routeNames.register}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Help put up posters",
          text: "Scan each poster you put up to log where it is. No account needed.",
          url,
        });
        return;
      } catch {
        // Cancelled or unsupported: fall back to copying.
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return [copied, share];
}

function Icon({ src, size }: { src: string; size: number }) {
  return <Image src={src} alt="" width={size} height={size} aria-hidden />;
}

export function RegisterButton() {
  const [active, handlers] = useHover();
  const lift = useLift(active);
  const wobble = useWobble(active, -12);

  return (
    <div className={styles.hoverArea} {...handlers}>
      <AnimatedLink
        href={routeNames.register}
        style={lift}
        className={`${styles.dashedRegister} ${dashed.dashed}`}
      >
        <animated.span style={wobble} className={styles.dashedIcon}>
          <Icon src={icons.camera.src} size={40} />
        </animated.span>
        <span className={styles.dashedRegisterText}>Register a poster</span>
      </AnimatedLink>
    </div>
  );
}

export function ShareButton() {
  const [copied, share] = useShare();
  const [active, handlers] = useHover();
  const lift = useLift(active);
  const wobble = useWobble(active, 12);

  return (
    <div className={styles.hoverArea} {...handlers}>
      <animated.button
        type="button"
        style={lift}
        className={`${styles.dashedShare} ${dashed.dashed}`}
        onClick={share}
      >
        <animated.span style={wobble} className={styles.dashedIcon}>
          <Icon src={icons.share.src} size={22} />
        </animated.span>
        {copied ? "Link copied!" : "Share with helpers"}
      </animated.button>
    </div>
  );
}
