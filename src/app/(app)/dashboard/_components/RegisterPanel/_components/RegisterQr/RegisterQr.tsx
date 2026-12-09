"use client";

import Image from "next/image";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

import { registerUrl } from "@/utils/registerUrl";

import styles from "./RegisterQr.module.css";

/** The QR code image's width and height, in pixels. The CSS shows it at
 *  half this, so it stays sharp on high-DPI screens. */
const QR_SIZE = 320;

/** The register page's QR code, drawn in the browser, with a placeholder
 *  filling its space until it's ready. */
export default function RegisterQr() {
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
