"use client";

import Sticker from "@/components/Sticker";

import RegisterButton from "../RegisterButton";
import ShareButton from "../ShareButton";
import RegisterQr from "./_components/RegisterQr";
import styles from "./RegisterPanel.module.css";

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
