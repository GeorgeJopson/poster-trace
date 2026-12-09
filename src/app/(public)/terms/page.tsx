import type { Metadata } from "next";

import UnderConstruction from "@/components/UnderConstruction";
import PublicNavigation from "@/components/PublicNavigation";

export const metadata: Metadata = {
  title: "Terms",
};

export default function TermsPage() {
  return (
    <>
      <PublicNavigation spacer />
      <UnderConstruction />
    </>
  );
}
