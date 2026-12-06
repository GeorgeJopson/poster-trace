import { getCampaignService, getPosterService } from "@di/container";
import CentralColumn from "@/components/CentralColumn";
import { randomStickerTilt } from "@/components/Sticker";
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
        {/* Tilts are picked here, on the server, so each request gets new
            ones without a hydration mismatch. */}
        <HowItWorks tilt={randomStickerTilt()} />
        <div className={styles.twoColumns}>
          <CampaignList campaigns={campaigns} sampleScanUrl={sampleScanUrl} />
          <RegisterPanel
            tilts={{
              heading: randomStickerTilt(),
              helpers: randomStickerTilt(),
            }}
          />
        </div>
      </div>
    </CentralColumn>
  );
}
