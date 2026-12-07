"use client";
import Image from "next/image";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

import Sticker from "@/components/Sticker";
import { registerUrl } from "@/utils/registerUrl";

import RegisterButton from "../RegisterButton";
import ShareButton from "../ShareButton";
import styles from "./RegisterPanel.module.css";

/** The QR code image's width and height, in pixels. The CSS shows it at
 *  half this, so it stays sharp on high-DPI screens. */
const QR_SIZE = 320;

/** The register page's QR code, drawn in the browser, with a placeholder
 *  filling its space until it's ready. */
function RegisterQr() {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    QRCode.toDataURL(registerUrl(), { margin: 1, width: QR_SIZE }).then(setSrc);
  }, []);
  return (
    <div className={styles.qr}>
      {src ? (
        // A data URL, so there's nothing for the image optimizer to fetch.
        <Image
          src={src}
          alt="QR code for the register page"
          width={QR_SIZE}
          height={QR_SIZE}
          unoptimized
        />
      ) : (
        <div className={styles.qrPlaceholder} />
      )}
    </div>
  );
}

/**
 * The "I'm putting posters up" panel, for owners and helpers out putting
 * posters up: Register a poster, then "Got helpers?" with a QR code and a
 * share button.
 */
export default function RegisterPanel() {
  return (
    <section className={styles.panel} aria-labelledby="putting-posters-up">
      <Sticker as="h2" id="putting-posters-up" className={styles.tab}>
        I&apos;m putting posters up
      </Sticker>
      <RegisterButton />
      <p className={styles.helperText}>
        Scan a poster you&apos;ve just put up with the register page to log
        where it is.
      </p>

      <div className={styles.helpers}>
        <Sticker as="p" size="small">
          Got helpers?
        </Sticker>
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
