import type { Metadata } from "next";
import { Suspense } from "react";

import { MemberDashboardPage } from "@/features/dashboard/member-dashboard-page";

export const metadata: Metadata = {
  title: "Finding a seat",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-svh items-center justify-center bg-[var(--color-bg)]">
          <p className="text-[15px] text-[var(--color-fg-muted)]">Loading…</p>
        </div>
      }
    >
      <MemberDashboardPage />
    </Suspense>
  );
}
