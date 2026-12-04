import { getCampaignService, getPosterService } from "@di/container";
import CentralColumn from "@/components/CentralColumn";
import { randomStickerTilt } from "@/components/Sticker";
import { withSignInRedirect } from "@/utils/withSignInRedirect";

import styles from "./Dashboard.module.css";
import CampaignCard from "./_components/CampaignCard";
import CreateCampaignDialog from "./_components/CreateCampaignDialog";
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
        <section aria-label="Your campaigns" className={styles.gridWrapper}>
          {campaigns.map((campaign) => (
            <CampaignCard
              key={campaign.id}
              campaign={campaign}
              sampleScanUrl={sampleScanUrl}
            />
          ))}
          <CreateCampaignDialog />
        </section>
      </div>
    </CentralColumn>
  );
}
