"use client";

import dynamic from "next/dynamic";

import type { OnboardingViaStop } from "@/features/onboarding/onboarding-route-map";
import type { SelectedLocation } from "@/features/location/types";
import { dynamicImportWithRetry } from "@/lib/lazy-with-retry";

const OnboardingRouteMap = dynamic(
  () =>
    dynamicImportWithRetry(() =>
      import("@/features/onboarding/onboarding-route-map").then(
        (m) => m.OnboardingRouteMap,
      ),
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[240px] items-center justify-center rounded-[20px] bg-[#f4f7f5] text-[13px] text-[var(--color-fg-muted)]">
        Loading map…
      </div>
    ),
  },
);

type DashboardMapPanelProps = {
  home: SelectedLocation | null;
  work: SelectedLocation | null;
  vias?: OnboardingViaStop[];
  className?: string;
};

/** Right-hand map — shows saved corridor from onboarding / profile. */
export function DashboardMapPanel({
  home,
  work,
  vias = [],
  className,
}: DashboardMapPanelProps) {
  const hasAny =
    (home?.lat != null && home?.lng != null) ||
    (work?.lat != null && work?.lng != null);

  if (!hasAny) {
    return (
      <div
        className={`flex h-full min-h-[240px] w-full flex-col items-center justify-center gap-2 rounded-[20px] bg-[#f4f7f5] px-6 text-center text-[13px] text-[var(--color-fg-muted)] ${className ?? ""}`}
      >
        <p className="font-medium text-[var(--color-fg)]">Your route map</p>
        <p>Complete onboarding with start & end locations to see your corridor here.</p>
      </div>
    );
  }

  return (
    <div className={`flex h-full min-h-[240px] w-full flex-col ${className ?? ""}`}>
      <OnboardingRouteMap home={home} work={work} vias={vias} fillHeight />
    </div>
  );
}
