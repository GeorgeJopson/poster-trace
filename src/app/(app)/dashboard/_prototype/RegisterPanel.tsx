"use client";
// PROTOTYPE — the "I'm putting posters up" panel: Register a poster, plus a
// Share with helpers button (the share menu on phones, copy link elsewhere).
// Uses the app's existing Button styles.
import { useState } from "react";

import Button from "@/components/Button";
import { routeNames } from "@/routeNames";

import styles from "./RegisterPanel.module.css";

function ShareButton() {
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

  return (
    <Button variant="outline" fontSize="1rem" type="button" onClick={share}>
      <span className={styles.buttonLabel}>
        {copied ? "✓ Link copied" : "🔗 Share with helpers"}
      </span>
    </Button>
  );
}

export default function RegisterPanel() {
  return (
    <section className={styles.panel} aria-labelledby="putting-up">
      <h2 id="putting-up" className={styles.kicker}>
        I&apos;m putting posters up
      </h2>
      <Button variant="filled" fontSize="1.25rem" href={routeNames.register}>
        <span className={styles.registerLabel}>📷 Register a poster</span>
      </Button>
      <p className={styles.helperText}>
        Scan the QR code on a poster you&apos;ve just put up to log where it is.
      </p>

      <div className={styles.helpers}>
        <p className={styles.helperTitle}>Got helpers?</p>
        <p className={styles.helperText}>
          They don&apos;t need an account. Send them the link and they can
          register posters as they put them up.
        </p>
        <ShareButton />
      </div>
    </section>
  );
}
