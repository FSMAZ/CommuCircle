import type { Metadata } from "next";

import { RoutePlannerPage } from "@/features/routes/route-planner-page";

export const metadata: Metadata = {
  title: "New daily route",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <RoutePlannerPage />;
}
