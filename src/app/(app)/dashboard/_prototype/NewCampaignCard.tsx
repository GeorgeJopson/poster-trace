"use client";
// PROTOTYPE — the dashed "New poster campaign" card, which lifts on a spring.
import { animated } from "@react-spring/web";

import CreateCampaignDialog from "../_components/CreateCampaignDialog";
import dashed from "./DashedButton.module.css";
import { useHover, useLift } from "./springs";
import styles from "./VariantE.module.css";

export default function NewCampaignCard() {
  const [active, handlers] = useHover();
  const lift = useLift(active);
  return (
    // The hover is on the still <li>, so the lift can't flicker it.
    <li {...handlers}>
      <CreateCampaignDialog
        trigger={
          <animated.button
            type="button"
            style={lift}
            className={`${styles.card} ${styles.newCard} ${dashed.dashed}`}
          >
            {/* Empty, so the title lines up with the campaign names. */}
            <span className={styles.fan} aria-hidden />
            <span className={styles.body}>
              <span className={styles.name}>New poster campaign</span>
              <span className={styles.target}>
                Choose where your posters&apos; QR codes lead
              </span>
            </span>
          </animated.button>
        }
      />
    </li>
  );
}
