import Link from "next/link";

import type { CampaignDto } from "@application/dto/CampaignDto";
import { routeNames } from "@/routeNames";

import EditCampaignDialog from "../../campaign/[campaignId]/_components/EditCampaignDialog/EditCampaignDialog";
import styles from "./CampaignCard.module.css";

interface CampaignCardProps {
  campaign: CampaignDto;
}

/** One campaign in the dashboard's list: its name, target and actions. */
export default function CampaignCard({ campaign }: CampaignCardProps) {
  const hasDesigns = campaign.posterDesigns.length > 0;
  const campaignHref = routeNames.campaign(campaign.id);

  return (
    <li className={styles.card}>
      {/* Room for the poster fan, so every name starts at the same place. */}
      <div className={styles.fan} />

      <div className={styles.body}>
        <div className={styles.nameRow}>
          <h3 className={styles.nameHeading}>
            <Link
              href={campaignHref}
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

        <nav className={styles.actions} aria-label={`${campaign.name} actions`}>
          <Link href={campaignHref} className={styles.action}>
            Add design
          </Link>
          {hasDesigns ? (
            <>
              <Link href={campaignHref} className={styles.action}>
                Make posters
              </Link>
              <Link href={routeNames.register} className={styles.action}>
                Register
              </Link>
              <Link
                href={routeNames.campaignAnalytics(campaign.id)}
                className={styles.action}
              >
                Analytics
              </Link>
            </>
          ) : (
            <>
              <span
                className={styles.actionDisabled}
                title="Add a poster design first"
              >
                Make posters
              </span>
              <span
                className={styles.actionDisabled}
                title="Make some posters first"
              >
                Register
              </span>
              <span
                className={styles.actionDisabled}
                title="No posters to scan yet"
              >
                Analytics
              </span>
            </>
          )}
        </nav>
      </div>
    </li>
  );
}
