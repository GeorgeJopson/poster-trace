"use client";

import type { CampaignDto } from "@application/dto/CampaignDto";
import { useHover } from "@/utils/springs";

import PosterFan from "../PosterFan";
import CampaignActions from "./_components/CampaignActions";
import CampaignHeader from "./_components/CampaignHeader";
import styles from "./CampaignCard.module.css";

interface CampaignCardProps {
  campaign: CampaignDto;
  /** The scan URL the poster previews' QR codes encode. */
  sampleScanUrl: string;
}

/**
 * One campaign in the dashboard's list: its poster fan, name, target and
 * actions. Hovering or focusing the card spreads the fan.
 */
export default function CampaignCard({
  campaign,
  sampleScanUrl,
}: CampaignCardProps) {
  const [active, hoverHandlers] = useHover();

  return (
    <li className={styles.card} {...hoverHandlers}>
      <div className={styles.fan}>
        <PosterFan
          campaign={campaign}
          sampleScanUrl={sampleScanUrl}
          spread={active}
        />
      </div>
      <div className={styles.body}>
        <CampaignHeader campaign={campaign} />
        <CampaignActions campaign={campaign} />
      </div>
    </li>
  );
}
