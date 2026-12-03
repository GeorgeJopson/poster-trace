import { getCampaignService, getPosterService } from "@di/container";
import CentralColumn from "@/components/CentralColumn";
import PrototypeSwitcher from "@/components/PrototypeSwitcher";
import { withSignInRedirect } from "@/utils/withSignInRedirect";

import styles from "./Dashboard.module.css";
import CampaignCard from "./_components/CampaignCard";
import CreateCampaignDialog from "./_components/CreateCampaignDialog";
import VariantE from "./_prototype/VariantE";
import { DASHBOARD_VARIANTS } from "./_prototype/variants";

// PROTOTYPE: landing-page variants via ?variant=A|E1|E2|E3. See
// ./_prototype/README.md. Variant A is the current page.
export default async function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  const campaigns = await withSignInRedirect(() =>
    getCampaignService().listMyCampaigns(),
  );
  const sampleScanUrl = await withSignInRedirect(async () =>
    getPosterService().sampleScanUrl(),
  );
  const raw = (await searchParams).variant;
  const variant = typeof raw === "string" ? raw.toUpperCase() : "A";
  const data = { campaigns, sampleScanUrl };

  return (
    <CentralColumn>
      {variant === "E1" && <VariantE {...data} fan="left" />}
      {variant === "E2" && <VariantE {...data} fan="plusEnd" />}
      {variant === "E3" && <VariantE {...data} fan="plusStart" />}
      {!["E1", "E2", "E3"].includes(variant) && (
        <div className={styles.wrapper}>
          <div className={styles.gridWrapper}>
            {campaigns.map((campaign) => (
              <CampaignCard
                key={campaign.id}
                campaign={campaign}
                sampleScanUrl={sampleScanUrl}
              />
            ))}
            <CreateCampaignDialog />
          </div>
        </div>
      )}
      <PrototypeSwitcher variants={DASHBOARD_VARIANTS} current={variant} />
    </CentralColumn>
  );
}
