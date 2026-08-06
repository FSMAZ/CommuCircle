import type { Metadata } from "next";

import { ConsentsPage } from "@/features/auth/consents-page";

export const metadata: Metadata = {
  title: "Agreements",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ConsentsPage />;
}
