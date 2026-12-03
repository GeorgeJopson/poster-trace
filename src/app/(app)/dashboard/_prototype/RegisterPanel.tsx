"use client";
// PROTOTYPE — the "I'm putting posters up" panel (E2 layout): Register a
// poster, then "Got helpers?" with a QR code and a share button.
// `buttons` picks a button style (see PanelButtons.tsx).
import QRCode from "qrcode";
import { useEffect, useState } from "react";

import { routeNames } from "@/routeNames";

import { type ButtonStyle, RegisterButton, ShareButton } from "./PanelButtons";
import styles from "./RegisterPanel.module.css";
import sticker from "./Sticker.module.css";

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

/**
 * How the two headings look. Unset: the S2T caps kicker and bold title.
 * - yellow: both are yellow stickers, like the steps label (L3)
 * - green: both are green stickers, to stand out on the yellow panel
 * - tab: the main sticker hangs over the panel's top edge
 * - mixed: the main heading is a sticker, "Got helpers?" stays plain
 */
export type PanelHeadings = "yellow" | "green" | "tab" | "mixed";

const MAIN_HEADING: Record<PanelHeadings, string> = {
  yellow: sticker.sticker,
  green: `${sticker.sticker} ${sticker.green}`,
  tab: `${sticker.sticker} ${styles.tab}`,
  mixed: sticker.sticker,
};

const HELPERS_HEADING: Record<PanelHeadings, string> = {
  yellow: `${sticker.sticker} ${sticker.small} ${sticker.tiltRight}`,
  green: `${sticker.sticker} ${sticker.green} ${sticker.small} ${sticker.tiltRight}`,
  tab: `${sticker.sticker} ${sticker.small} ${sticker.tiltRight}`,
  mixed: styles.helperTitle,
};

export default function RegisterPanel({
  buttons,
  stretch = false,
  headings,
}: {
  buttons: ButtonStyle;
  /** Fill the column's height, with the content kept at the top. */
  stretch?: boolean;
  headings?: PanelHeadings;
}) {
  return (
    <section
      className={`${styles.panel} ${stretch ? styles.stretch : ""}`}
      aria-labelledby="putting-up"
    >
      <h2
        id="putting-up"
        className={headings ? MAIN_HEADING[headings] : styles.kicker}
      >
        I&apos;m putting posters up
      </h2>
      <RegisterButton variant={buttons} />
      <p className={styles.helperText}>
        Scan the QR code on a poster you&apos;ve just put up to log where it is.
      </p>

      <div className={styles.helpers}>
        <p
          className={headings ? HELPERS_HEADING[headings] : styles.helperTitle}
        >
          Got helpers?
        </p>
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
