import { getCampaignService } from "@di/container";
import CentralColumn from "@/components/CentralColumn";
import { withSignInRedirect } from "@/utils/withSignInRedirect";

import styles from "./Dashboard.module.css";
import CampaignList from "./_components/CampaignList";

export default async function DashboardPage() {
  const campaigns = await withSignInRedirect(() =>
    getCampaignService().listMyCampaigns(),
  );
  return (
    <CentralColumn>
      <div className={styles.wrapper}>
        <div className={styles.twoColumns}>
          <CampaignList campaigns={campaigns} />
          {/* The right column is kept for the "I'm putting posters up" panel. */}
        </div>
      </div>
    </CentralColumn>
  );
}
