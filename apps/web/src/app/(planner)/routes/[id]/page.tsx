import type { Metadata } from "next";

import { RoutePlannerPage } from "@/features/routes/route-planner-page";

export const metadata: Metadata = {
  title: "Edit daily route",
  robots: { index: false, follow: false },
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  return <RoutePlannerPage routeId={id} />;
}
