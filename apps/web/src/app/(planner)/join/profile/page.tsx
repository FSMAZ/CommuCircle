import type { Metadata } from "next";

import { RiderProfilePage } from "@/features/profile/rider-profile-page";

export const metadata: Metadata = {
  title: "Your profile",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <RiderProfilePage />;
}
