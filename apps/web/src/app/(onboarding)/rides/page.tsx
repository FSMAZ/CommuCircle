import type { Metadata } from "next";

import { DiscoveryPage } from "@/features/discovery/discovery-page";

export const metadata: Metadata = {
  title: "Find a seat",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <DiscoveryPage />;
}
