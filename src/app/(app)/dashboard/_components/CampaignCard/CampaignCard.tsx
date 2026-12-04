"use client";

import Link from "next/link";

import type { CampaignDto } from "@application/dto/CampaignDto";
import EditCampaignDialog from "@/components/EditCampaignDialog";
import { routeNames } from "@/routeNames";
import { useHover } from "@/utils/springs";

import PosterFan from "../PosterFan";
import styles from "./CampaignCard.module.css";

interface CampaignCardProps {
  campaign: CampaignDto;
  /** The scan URL the poster previews' QR codes encode. */
  sampleScanUrl: string;
}

interface CampaignAction {
  label: string;
  href: string;
  /** Why the action isn't available yet, while the campaign has no poster
   *  designs. Absent for actions that are always available. */
  disabledHint?: string;
}

/** The card's actions, in order. */
function campaignActions(campaign: CampaignDto): CampaignAction[] {
  const campaignHref = routeNames.campaign(campaign.id);
  return [
    { label: "Add design", href: campaignHref },
    {
      label: "Make posters",
      href: campaignHref,
      disabledHint: "Add a poster design first",
    },
    {
      label: "Register",
      href: routeNames.register,
      disabledHint: "Make some posters first",
    },
    {
      label: "Analytics",
      href: routeNames.campaignAnalytics(campaign.id),
      disabledHint: "No posters to scan yet",
    },
  ];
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

        <nav className={styles.actions} aria-label={`${campaign.name} actions`}>
          {campaignActions(campaign).map(({ label, href, disabledHint }) =>
            disabledHint && !hasDesigns ? (
              <span
                key={label}
                className={styles.actionDisabled}
                title={disabledHint}
              >
                {label}
              </span>
            ) : (
              <Link key={label} href={href} className={styles.action}>
                {label}
              </Link>
            ),
          )}
        </nav>
      </div>
    </li>
  );
}
