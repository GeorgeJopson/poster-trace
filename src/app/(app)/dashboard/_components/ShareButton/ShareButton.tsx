"use client";
import { useState } from "react";

import LiftingDashedButton from "@/components/LiftingDashedButton";
import { icons } from "@/imageDetails";
import { registerUrl } from "@/utils/registerUrl";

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

  return (
    <LiftingDashedButton
      type="button"
      icon={{ src: icons.share.src, size: 22, degrees: 12 }}
      className={styles.share}
      onClick={share}
    >
      {copied ? "Link copied!" : "Share with helpers"}
    </LiftingDashedButton>
  );
}
