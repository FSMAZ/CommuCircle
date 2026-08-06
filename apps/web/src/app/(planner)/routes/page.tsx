import type { Metadata } from "next";

import { RoutesListPage } from "@/features/routes/routes-list-page";

export const metadata: Metadata = {
  title: "Daily routes",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <RoutesListPage />;
}
