import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminPricingPage } from "@/features/admin/admin-pricing-page";

export const metadata: Metadata = {
  title: "Admin · Pricing",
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
      <AdminPricingPage />
    </Suspense>
  );
}
