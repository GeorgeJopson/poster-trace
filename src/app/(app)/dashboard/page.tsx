import { getCampaignService, getPosterService } from "@di/container";
import CentralColumn from "@/components/CentralColumn";
import { randomStickerTilt } from "@/components/Sticker";
import { withSignInRedirect } from "@/utils/withSignInRedirect";

import styles from "./Dashboard.module.css";
import CampaignList from "./_components/CampaignList";
import HowItWorks from "./_components/HowItWorks";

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
        {/* Picked here, on the server, so each request gets a new tilt
            without a hydration mismatch. */}
        <HowItWorks tilt={randomStickerTilt()} />
        <div className={styles.twoColumns}>
          <CampaignList campaigns={campaigns} sampleScanUrl={sampleScanUrl} />
          {/* The right column is kept for the "I'm putting posters up" panel. */}
        </div>
      </div>
    </CentralColumn>
  );
}
