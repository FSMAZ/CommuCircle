import type { Metadata } from "next";

import { ReadyPage } from "@/features/auth/ready-page";

export const metadata: Metadata = {
  title: "You’re ready",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ReadyPage />;
}
