import type { Metadata } from "next";

import { RiderDashboardPage } from "@/features/rider-dashboard/rider-dashboard-page";

export const metadata: Metadata = {
  title: "Finding a seat",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <RiderDashboardPage />;
}
