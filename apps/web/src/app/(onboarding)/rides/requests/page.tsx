import type { Metadata } from "next";

import { RideRequestsPage } from "@/features/discovery/ride-requests-page";

export const metadata: Metadata = {
  title: "Ride requests",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <RideRequestsPage />;
}
