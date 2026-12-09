import type { Metadata } from "next";

import AuthCard from "@/components/AuthCard";

import RequestPasswordResetForm from "./_components/RequestPasswordResetForm";
import PublicNavigation from "@/components/PublicNavigation";

export const metadata: Metadata = {
  title: "Reset password",
};

// Open to everyone.
export default function PasswordResetPage() {
  return (
    <>
      <PublicNavigation spacer />
      <AuthCard heading="Reset password">
        <RequestPasswordResetForm />
      </AuthCard>
    </>
  );
}
