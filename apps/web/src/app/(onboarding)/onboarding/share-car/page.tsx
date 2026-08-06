import type { Metadata } from "next";

import { DriverSetupPage } from "@/features/onboarding/driver-setup-page";

export const metadata: Metadata = {
  title: "Share your car",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <DriverSetupPage />;
}
