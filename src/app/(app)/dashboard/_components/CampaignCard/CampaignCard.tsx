"use client";

import Link from "next/link";

import type { CampaignDto } from "@application/dto/CampaignDto";
import { routeNames } from "@/routeNames";
import { useHover } from "@/utils/springs";

import EditCampaignDialog from "../../campaign/[campaignId]/_components/EditCampaignDialog/EditCampaignDialog";
import PosterFan from "../PosterFan";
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
  const hasDesigns = campaign.posterDesigns.length > 0;
  const campaignHref = routeNames.campaign(campaign.id);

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
