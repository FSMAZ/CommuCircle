import { Suspense } from "react";

import { SharedRoutePage } from "@/features/routes/share/shared-route-page";

export const metadata = {
  title: "Shared route",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-svh items-center justify-center">
          <p className="text-[15px] text-[var(--color-fg-muted)]">Loading route…</p>
        </main>
      }
    >
      <SharedRoutePage />
    </Suspense>
  );
}
