import type { CampaignDto } from "@application/dto/CampaignDto";
import { routeNames } from "@/routeNames";

import ActionLink from "./_components/ActionLink";
import styles from "./CampaignActions.module.css";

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

/** The campaign card's row of actions. */
export default function CampaignActions({
  campaign,
}: {
  campaign: CampaignDto;
}) {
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
