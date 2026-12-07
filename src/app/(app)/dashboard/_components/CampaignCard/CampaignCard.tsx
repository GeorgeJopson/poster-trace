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

function CampaignHeader({ campaign }: { campaign: CampaignDto }) {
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

function ActionLink({
  label,
  href,
  unavailableHint,
}: {
  label: string;
  href: string;
  /** Why the action isn't available yet; absent when it is. */
  unavailableHint?: string;
}) {
  if (unavailableHint) {
    return (
      <span className={styles.actionDisabled} title={unavailableHint}>
        {label}
      </span>
    );
  }
  return (
    <Link href={href} className={styles.action}>
      {label}
    </Link>
  );
}

function CampaignActions({ campaign }: { campaign: CampaignDto }) {
  const hasDesigns = campaign.posterDesigns.length > 0;
  return (
    <nav className={styles.actions} aria-label={`${campaign.name} actions`}>
      {campaignActions(campaign).map(({ label, href, disabledHint }) => (
        <ActionLink
          key={label}
          label={label}
          href={href}
          unavailableHint={hasDesigns ? undefined : disabledHint}
        />
      ))}
    </nav>
  );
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
