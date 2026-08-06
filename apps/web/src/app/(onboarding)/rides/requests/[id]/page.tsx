import type { Metadata } from "next";

import { RideRequestDetailPage } from "@/features/discovery/ride-requests-page";

export const metadata: Metadata = {
  title: "Request status",
  robots: { index: false, follow: false },
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  return <RideRequestDetailPage id={id} />;
}
