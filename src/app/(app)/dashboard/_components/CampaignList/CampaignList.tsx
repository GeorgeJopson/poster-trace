import type { CampaignDto } from "@application/dto/CampaignDto";

import CampaignCard from "../CampaignCard";
import NewCampaignCard from "../NewCampaignCard";
import styles from "./CampaignList.module.css";

interface CampaignListProps {
  /** In creation order. */
  campaigns: CampaignDto[];
  /** The scan URL the poster previews' QR codes encode. */
  sampleScanUrl: string;
}

/** The owner's campaigns, then a card to create another. */
export default function CampaignList({
  campaigns,
  sampleScanUrl,
}: CampaignListProps) {
  return (
    <section aria-label="Your campaigns">
      <ul className={styles.list}>
        {campaigns.map((campaign) => (
          <CampaignCard
            key={campaign.id}
            campaign={campaign}
            sampleScanUrl={sampleScanUrl}
          />
        ))}
        <NewCampaignCard />
      </ul>
    </section>
  );
}
