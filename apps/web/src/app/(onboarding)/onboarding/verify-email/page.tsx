import type { Metadata } from "next";

import { VerifyEmailPage } from "@/features/auth/verify-email-page";

export const metadata: Metadata = {
  title: "Verify email",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <VerifyEmailPage />;
}
