"use client";
// PROTOTYPE — "Register a poster" and "Share with helpers" in several button
// styles, trying to make them feel like Poster Trace rather than generic UI:
//   current: the approved E2 buttons (emoji, plain pills)
//   brand:   the app's own Button (filledWithOutline + shimmer), Bungee arrow link
//   dashed:  dashed cards like the campaign cards, icons wobble on hover
//   poster:  little paper posters, tilted, straighten and lift on hover
//   stamp:   dark green block with an offset outline ring, like the home
//            page's call to action
import Image from "next/image";
import Link from "next/link";
import { animated } from "@react-spring/web";
import { useState } from "react";

import Button from "@/components/Button";
import DashedCard from "@/components/DashedCard";
import { icons } from "@/imageDetails";
import { routeNames } from "@/routeNames";
import useBoop from "@/utils/useBoop";
import useHoverRotation from "@/utils/useHoverRotation";

import styles from "./PanelButtons.module.css";

export type ButtonStyle = "current" | "brand" | "dashed" | "poster" | "stamp";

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

/* ---------- Register a poster ---------- */

export function RegisterButton({ variant }: { variant: ButtonStyle }) {
  const [rotation, rotationHandlers] = useHoverRotation({ rotation: -12 });

  switch (variant) {
    case "brand":
      return (
        <div className={styles.brandRegister}>
          <Button
            variant="filledWithOutline"
            fontSize="1.25rem"
            href={routeNames.register}
          >
            <span className={styles.brandRegisterLabel}>Register a poster</span>
          </Button>
        </div>
      );
    case "dashed":
      return (
        <DashedCard
          as={Link}
          href={routeNames.register}
          className={styles.dashedRegister}
          {...rotationHandlers}
        >
          <animated.span style={rotation} className={styles.dashedIcon}>
            <Icon src={icons.map.src} size={40} />
          </animated.span>
          <span className={styles.dashedRegisterText}>Register a poster</span>
        </DashedCard>
      );
    case "poster":
      return (
        <Link href={routeNames.register} className={styles.posterRegister}>
          <span className={styles.posterQr} aria-hidden />
          <span className={styles.posterRegisterText}>
            Register
            <br />a poster
          </span>
          <span className={styles.posterHint}>Scan · name · pin</span>
        </Link>
      );
    case "stamp":
      return (
        <Link href={routeNames.register} className={styles.stampRegister}>
          Register a poster
        </Link>
      );
    default:
      return (
        <Link href={routeNames.register} className={styles.currentRegister}>
          <span className={styles.currentIcon} aria-hidden>
            📷
          </span>
          Register a poster
        </Link>
      );
  }
}

/* ---------- Share with helpers ---------- */

export function ShareButton({ variant }: { variant: ButtonStyle }) {
  const [copied, share] = useShare();
  const [boop, triggerBoop] = useBoop({ x: 6, timing: 150 });
  const [rotation, rotationHandlers] = useHoverRotation({ rotation: 12 });
  const label = copied ? "Link copied!" : "Share with helpers";

  switch (variant) {
    case "brand":
      return (
        <button
          type="button"
          className={styles.brandShare}
          onClick={share}
          onMouseEnter={triggerBoop}
        >
          {label}
          <animated.span style={boop} className={styles.brandArrow}>
            <Icon src={icons.rightArrow.src} size={20} />
          </animated.span>
        </button>
      );
    case "dashed":
      return (
        <DashedCard
          as="button"
          type="button"
          className={styles.dashedShare}
          onClick={share}
          {...rotationHandlers}
        >
          <animated.span style={rotation} className={styles.dashedSmallIcon}>
            <Icon src={icons.clipboard.src} size={22} />
          </animated.span>
          {label}
        </DashedCard>
      );
    case "poster":
      return (
        <button type="button" className={styles.posterShare} onClick={share}>
          <Icon src={icons.clipboard.src} size={20} />
          {label}
        </button>
      );
    case "stamp":
      return (
        <button type="button" className={styles.stampShare} onClick={share}>
          <Icon src={icons.clipboard.src} size={20} />
          {label}
        </button>
      );
    default:
      return (
        <button type="button" className={styles.currentShare} onClick={share}>
          <span aria-hidden>{copied ? "✓" : "🔗"}</span>
          {copied ? "Link copied" : "Share with helpers"}
        </button>
      );
  }
}
