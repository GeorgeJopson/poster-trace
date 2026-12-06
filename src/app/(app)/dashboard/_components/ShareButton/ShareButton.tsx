"use client";
// "Share with helpers", in the shared dashed button style. On hover or focus
// it lifts and its Feather icon wobbles, both on springs. The hover is
// tracked on a still wrapper so the lift can't flicker it.
import { animated } from "@react-spring/web";
import Image from "next/image";
import { useState } from "react";

import DashedButton from "@/components/DashedButton";
import { icons } from "@/imageDetails";
import { registerUrl } from "@/utils/registerUrl";
import { useHover, useLift, useWobble } from "@/utils/springs";

import styles from "./ShareButton.module.css";

/**
 * Shares the register page, or copies its link where sharing isn't
 * supported or fails. Cancelling the share sheet does nothing more.
 */
function useShare() {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = registerUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Help put up posters",
          text: "Scan each poster with the register page to log where it is. No account needed.",
          url,
        });
        return;
      } catch (error) {
        // The owner closed the share sheet: they chose not to share.
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        // Refused or failed: fall back to copying.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch (error) {
      // Nothing was copied, so don't say it was.
      console.error(error);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return [copied, share] as const;
}

export default function ShareButton() {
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
          <Image
            src={icons.share.src}
            alt=""
            width={22}
            height={22}
            aria-hidden
          />
        </animated.span>
        {copied ? "Link copied!" : "Share with helpers"}
      </DashedButton>
    </div>
  );
}
