import type { Metadata } from "next";

import { CaptainSetupPage } from "@/features/captain-setup/captain-setup-page";

export const metadata: Metadata = {
  title: "Become a Captain",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <CaptainSetupPage />;
}
