import type { Metadata } from "next";

import UnderConstruction from "@/components/UnderConstruction";
import PublicNavigation from "@/components/PublicNavigation";

export const metadata: Metadata = {
  title: "Privacy",
};

export default function PrivacyPage() {
  return (
    <>
      <PublicNavigation spacer />
      <UnderConstruction />
    </>
  );
}
