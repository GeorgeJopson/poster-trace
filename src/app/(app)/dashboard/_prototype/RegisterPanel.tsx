"use client";
// PROTOTYPE — the "I'm putting posters up" panel, in three layouts:
//   share:  side panel stretched to the campaigns' height, with a Share button
//   qr:     side panel stretched to the campaigns' height, with a QR code
//           helpers scan to open the register page on their phone
//   banner: a full-width strip above the campaigns, with a Share button
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

import { routeNames } from "@/routeNames";

import styles from "./RegisterPanel.module.css";

export type RegisterPanelLayout = "share" | "qr" | "banner";

function registerUrl() {
  return `${window.location.origin}${routeNames.register}`;
}

function ShareButton() {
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
        // Cancelled or unsupported: fall back to copying.
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button type="button" className={styles.shareButton} onClick={share}>
      <span aria-hidden>{copied ? "✓" : "🔗"}</span>
      {copied ? "Link copied" : "Share with helpers"}
    </button>
  );
}

function RegisterQr() {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    QRCode.toDataURL(registerUrl(), { margin: 1, width: 320 }).then(setSrc);
  }, []);
  return (
    <div className={styles.qr}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="QR code for the register page" />
      ) : (
        <div className={styles.qrPlaceholder} />
      )}
    </div>
  );
}

function RegisterButton({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href={routeNames.register}
      className={compact ? styles.bigButtonCompact : styles.bigButton}
    >
      <span className={styles.bigIcon} aria-hidden>
        📷
      </span>
      Register a poster
    </Link>
  );
}

export default function RegisterPanel({
  layout,
}: {
  layout: RegisterPanelLayout;
}) {
  if (layout === "banner") {
    return (
      <section className={styles.banner} aria-labelledby="putting-up">
        <div className={styles.bannerMain}>
          <h2 id="putting-up" className={styles.kicker}>
            I&apos;m putting posters up
          </h2>
          <RegisterButton compact />
        </div>
        <div className={styles.bannerShare}>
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

  return (
    <section className={styles.panel} aria-labelledby="putting-up">
      <h2 id="putting-up" className={styles.kicker}>
        I&apos;m putting posters up
      </h2>
      <RegisterButton />
      <p className={styles.helperText}>
        Scan the QR code on a poster you&apos;ve just put up to log where it is.
      </p>

      <div className={styles.helpers}>
        <p className={styles.helperTitle}>Got helpers?</p>
        {layout === "qr" ? (
          <>
            <p className={styles.helperText}>
              They don&apos;t need an account. Have them scan this to start
              registering posters on their phone.
            </p>
            <RegisterQr />
            <ShareButton />
          </>
        ) : (
          <>
            <p className={styles.helperText}>
              They don&apos;t need an account. Send them the link and they can
              register posters as they put them up.
            </p>
            <ShareButton />
          </>
        )}
      </div>
    </section>
  );
}
