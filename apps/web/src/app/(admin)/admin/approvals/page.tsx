import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminApprovalsPage } from "@/features/admin/admin-approvals-page";

export const metadata: Metadata = {
  title: "Admin · Car approvals",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-svh items-center justify-center">
          <p className="text-[15px] text-[var(--color-fg-muted)]">Loading…</p>
        </div>
      }
    >
      <AdminApprovalsPage />
    </Suspense>
  );
}
