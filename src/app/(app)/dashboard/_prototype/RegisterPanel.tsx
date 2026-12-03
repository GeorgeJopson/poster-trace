"use client";
// PROTOTYPE — the "I'm putting posters up" panel (E2 layout): Register a
// poster, then "Got helpers?" with a QR code and a share button.
// `buttons` picks a button style (see PanelButtons.tsx).
import QRCode from "qrcode";
import { useEffect, useState } from "react";

import { routeNames } from "@/routeNames";

import { type ButtonStyle, RegisterButton, ShareButton } from "./PanelButtons";
import styles from "./RegisterPanel.module.css";

function registerUrl() {
  return `${window.location.origin}${routeNames.register}`;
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

export default function RegisterPanel({
  buttons,
  stretch = false,
}: {
  buttons: ButtonStyle;
  /** Fill the column's height, with the content kept at the top. */
  stretch?: boolean;
}) {
  return (
    <section
      className={`${styles.panel} ${stretch ? styles.stretch : ""}`}
      aria-labelledby="putting-up"
    >
      <h2 id="putting-up" className={styles.kicker}>
        I&apos;m putting posters up
      </h2>
      <RegisterButton variant={buttons} />
      <p className={styles.helperText}>
        Scan the QR code on a poster you&apos;ve just put up to log where it is.
      </p>

      <div className={styles.helpers}>
        <p className={styles.helperTitle}>Got helpers?</p>
        <p className={styles.helperText}>
          They don&apos;t need an account. Have them scan this to start
          registering posters on their phone.
        </p>
        <RegisterQr />
        <ShareButton variant={buttons} />
      </div>
    </section>
  );
}
