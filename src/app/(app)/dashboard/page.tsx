import { getCampaignService, getPosterService } from "@di/container";
import CentralColumn from "@/components/CentralColumn";
import { withSignInRedirect } from "@/utils/withSignInRedirect";

import styles from "./Dashboard.module.css";
import CampaignList from "./_components/CampaignList";
import HowItWorks from "./_components/HowItWorks";
import RegisterPanel from "./_components/RegisterPanel";

export default async function DashboardPage() {
  const campaigns = await withSignInRedirect(() =>
    getCampaignService().listMyCampaigns(),
  );
  const sampleScanUrl = await withSignInRedirect(async () =>
    getPosterService().sampleScanUrl(),
  );
  return (
    <CentralColumn>
      <div className={styles.wrapper}>
        <HowItWorks />
        <div className={styles.twoColumns}>
          <CampaignList campaigns={campaigns} sampleScanUrl={sampleScanUrl} />
          <RegisterPanel />
        </div>
      </div>
    </CentralColumn>
  );
}
