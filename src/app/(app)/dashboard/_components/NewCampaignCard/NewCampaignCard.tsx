"use client";

import LiftingDashedButton from "@/components/LiftingDashedButton";

import CreateCampaignDialog from "../CreateCampaignDialog";
import styles from "./NewCampaignCard.module.css";

/** The dashed card at the end of the campaign list, which lifts on hover. */
export default function NewCampaignCard() {
  return (
    <li>
      <CreateCampaignDialog
        trigger={
          <LiftingDashedButton type="button" className={styles.card}>
            <span className={styles.fan} aria-hidden />
            <span className={styles.body}>
              <span className={styles.title}>New poster campaign</span>
              <span className={styles.subtitle}>
                Choose where your posters&apos; QR codes lead
              </span>
            </span>
          </LiftingDashedButton>
        }
      />
    </li>
  );
}
