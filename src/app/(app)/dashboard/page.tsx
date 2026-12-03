import { getCampaignService, getPosterService } from "@di/container";
import CentralColumn from "@/components/CentralColumn";
import { withSignInRedirect } from "@/utils/withSignInRedirect";

import VariantE from "./_prototype/VariantE";

export default async function DashboardPage() {
  const campaigns = await withSignInRedirect(() =>
    getCampaignService().listMyCampaigns(),
  );
  const sampleScanUrl = await withSignInRedirect(async () =>
    getPosterService().sampleScanUrl(),
  );

  return (
    <CentralColumn>
      <VariantE campaigns={campaigns} sampleScanUrl={sampleScanUrl} />
    </CentralColumn>
  );
}
