"use client";
import { animated } from "@react-spring/web";

import DashedButton from "@/components/DashedButton";
import { useHover, useLift } from "@/utils/springs";

import CreateCampaignDialog from "../CreateCampaignDialog";
import styles from "./NewCampaignCard.module.css";

/** The dashed card at the end of the campaign list, which lifts on hover. */
export default function NewCampaignCard() {
  const [active, handlers] = useHover();
  const lift = useLift(active);
  return (
    // The hover is on the still <li>, so the lift can't flicker it.
    <li {...handlers}>
      <CreateCampaignDialog
        trigger={
          <DashedButton
            as={animated.button}
            type="button"
            style={lift}
            className={styles.card}
          >
            {/* Empty, so the title lines up with the campaign names. */}
            <span className={styles.fan} aria-hidden />
            <span className={styles.body}>
              <span className={styles.title}>New poster campaign</span>
              <span className={styles.subtitle}>
                Choose where your posters&apos; QR codes lead
              </span>
            </span>
          </DashedButton>
        }
      />
    </li>
  );
}
