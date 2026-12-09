import Link from "next/link";

import type { CampaignDto } from "@application/dto/CampaignDto";
import EditCampaignDialog from "@/components/EditCampaignDialog";
import { routeNames } from "@/routeNames";

import styles from "./CampaignHeader.module.css";

/** The campaign card's name, settings gear and target. */
export default function CampaignHeader({
  campaign,
}: {
  campaign: CampaignDto;
}) {
  return (
    <>
      <div className={styles.nameRow}>
        <h3 className={styles.nameHeading}>
          <Link
            href={routeNames.campaign(campaign.id)}
            className={styles.name}
            title={campaign.name}
          >
            {campaign.name}
          </Link>
        </h3>
        <div className={styles.settings}>
          <EditCampaignDialog campaign={campaign} />
        </div>
      </div>
      <p className={styles.target}>{campaign.target}</p>
    </>
  );
}
