"use client";
// PROTOTYPE — "Register a poster" and "Share with helpers":
//   current: the approved E2 buttons (emoji, plain pills)
//   dashed:  the shared dashed button style (DashedButton.module.css), with
//            Feather icons that wobble on hover
import Image from "next/image";
import Link from "next/link";
import { animated } from "@react-spring/web";
import { useState } from "react";

import { icons } from "@/imageDetails";
import { routeNames } from "@/routeNames";
import useHoverRotation from "@/utils/useHoverRotation";

import dashed from "./DashedButton.module.css";
import styles from "./PanelButtons.module.css";

export type ButtonStyle = "current" | "dashed";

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

export function RegisterButton({ variant }: { variant: ButtonStyle }) {
  const [rotation, rotationHandlers] = useHoverRotation({ rotation: -12 });

  if (variant === "dashed") {
    return (
      <Link
        href={routeNames.register}
        className={`${styles.dashedRegister} ${dashed.dashed}`}
        {...rotationHandlers}
      >
        <animated.span style={rotation} className={styles.dashedIcon}>
          <Icon src={icons.camera.src} size={40} />
        </animated.span>
        <span className={styles.dashedRegisterText}>Register a poster</span>
      </Link>
    );
  }
  return (
    <Link href={routeNames.register} className={styles.currentRegister}>
      <span className={styles.currentIcon} aria-hidden>
        📷
      </span>
      Register a poster
    </Link>
  );
}

export function ShareButton({ variant }: { variant: ButtonStyle }) {
  const [copied, share] = useShare();
  const [rotation, rotationHandlers] = useHoverRotation({ rotation: 12 });

  if (variant === "dashed") {
    return (
      <button
        type="button"
        className={`${styles.dashedShare} ${dashed.dashed}`}
        onClick={share}
        {...rotationHandlers}
      >
        <animated.span style={rotation} className={styles.dashedIcon}>
          <Icon src={icons.share.src} size={22} />
        </animated.span>
        {copied ? "Link copied!" : "Share with helpers"}
      </button>
    );
  }
  return (
    <button type="button" className={styles.currentShare} onClick={share}>
      <span aria-hidden>{copied ? "✓" : "🔗"}</span>
      {copied ? "Link copied" : "Share with helpers"}
    </button>
  );
}
