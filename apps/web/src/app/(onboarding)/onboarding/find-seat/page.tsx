import type { Metadata } from "next";

import { RiderSetupPage } from "@/features/onboarding/rider-setup-page";

export const metadata: Metadata = {
  title: "Find a seat",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <RiderSetupPage />;
}
