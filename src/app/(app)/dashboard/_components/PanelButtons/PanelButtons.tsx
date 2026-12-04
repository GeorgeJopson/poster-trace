"use client";
// "Register a poster" and "Share with helpers", in the shared dashed button
// style. On hover or focus they lift and their Feather icons wobble, both on
// springs. The hover is tracked on a still wrapper so the lift can't flicker
// it.
import { animated } from "@react-spring/web";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import DashedButton from "@/components/DashedButton";
import { icons } from "@/imageDetails";
import { routeNames } from "@/routeNames";
import { useHover, useLift, useWobble } from "@/utils/springs";

import styles from "./PanelButtons.module.css";

const AnimatedLink = animated(Link);

/** The register page's absolute URL, for sharing and the QR code. */
export function registerUrl() {
  return `${window.location.origin}${routeNames.register}`;
}

/** Shares the register page, or copies its link where sharing fails. */
function useShare() {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = registerUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Help put up posters",
          text: "Scan each poster you put up to log where it is. No account needed.",
          url,
        });
        return;
      } catch {
        // Cancelled or refused: fall back to copying.
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return [copied, share] as const;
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
      <DashedButton
        as={AnimatedLink}
        href={routeNames.register}
        style={lift}
        className={styles.register}
      >
        <animated.span style={wobble} className={styles.icon}>
          <Icon src={icons.camera.src} size={40} />
        </animated.span>
        <span className={styles.registerText}>Register a poster</span>
      </DashedButton>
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
      <DashedButton
        as={animated.button}
        type="button"
        style={lift}
        className={styles.share}
        onClick={share}
      >
        <animated.span style={wobble} className={styles.icon}>
          <Icon src={icons.share.src} size={22} />
        </animated.span>
        {copied ? "Link copied!" : "Share with helpers"}
      </DashedButton>
    </div>
  );
}
