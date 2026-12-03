"use client";
// PROTOTYPE — the "I'm putting posters up" panel: a sticker heading hanging
// off its top edge, Register a poster, then "Got helpers?" with a QR code and
// a share button. Fills its column's height, content at the top.
import QRCode from "qrcode";
import { useEffect, useState } from "react";

import { routeNames } from "@/routeNames";

import { RegisterButton, ShareButton } from "./PanelButtons";
import styles from "./RegisterPanel.module.css";
import sticker from "./Sticker.module.css";
import type { StickerTilts } from "./VariantE";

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

export default function RegisterPanel({ tilts }: { tilts: StickerTilts }) {
  return (
    <section className={styles.panel} aria-labelledby="putting-up">
      <h2
        id="putting-up"
        className={`${sticker.sticker} ${styles.tab}`}
        style={{ rotate: `${tilts.panel}deg` }}
      >
        I&apos;m putting posters up
      </h2>
      <RegisterButton />
      <p className={styles.helperText}>
        Scan the QR code on a poster you&apos;ve just put up to log where it is.
      </p>

      <div className={styles.helpers}>
        <p
          className={`${sticker.sticker} ${sticker.small}`}
          style={{ rotate: `${tilts.helpers}deg` }}
        >
          Got helpers?
        </p>
        <p className={styles.helperText}>
          They don&apos;t need an account. Have them scan this to start
          registering posters on their phone.
        </p>
        <RegisterQr />
        <ShareButton />
      </div>
    </section>
  );
}
