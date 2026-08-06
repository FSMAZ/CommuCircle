import type { Metadata } from "next";

import { DetailsSetupPage } from "@/features/details-setup/details-setup-page";

export const metadata: Metadata = {
  title: "Complete your profile",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <DetailsSetupPage />;
}
