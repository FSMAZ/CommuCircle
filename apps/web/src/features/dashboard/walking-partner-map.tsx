"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";

import { loadWalkSchedules } from "@/features/dashboard/walking-partner-logic";

const WalkingPartnerMapInner = dynamic(
  () =>
    import("@/features/dashboard/walking-partner-map-inner").then(
      (m) => m.WalkingPartnerMapInner,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[240px] items-center justify-center bg-[#eef2f0] text-[13px] text-[var(--color-fg-muted)]">
        Loading walk map…
      </div>
    ),
  },
);

export type WalkMapPoint = {
  lat: number;
  lng: number;
  label: string;
};

export type WalkingPartnerMapPanelProps = {
  home: WalkMapPoint | null;
  work: WalkMapPoint | null;
  className?: string;
};

export function WalkingPartnerMapPanel(props: WalkingPartnerMapPanelProps) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    window.addEventListener("cc-walk-schedule-updated", bump);
    window.addEventListener("storage", bump);
    return () => {
      window.removeEventListener("cc-walk-schedule-updated", bump);
      window.removeEventListener("storage", bump);
    };
  }, []);

  const meetPoint = useMemo(() => {
    void tick;
    const schedules = loadWalkSchedules();
    const first = schedules[0];
    if (!first || !props.home || !props.work) return null;
    return {
      lat: (props.home.lat + props.work.lat) / 2,
      lng: (props.home.lng + props.work.lng) / 2,
      label: first.meetPoint,
    };
  }, [props.home, props.work, tick]);
  if (!props.home && !props.work) {
    return (
      <div
        className={`flex h-full min-h-[280px] flex-col items-center justify-center gap-2 bg-[#eef2f0] px-6 text-center ${props.className ?? ""}`}
      >
        <p className="font-medium text-[var(--color-fg)]">Walk corridor map</p>
        <p className="max-w-xs text-[13px] text-[var(--color-fg-muted)]">
          Add home & work in Schedule — your walking route and meet points show
          here.
        </p>
      </div>
    );
  }

  return (
    <div className={`h-full min-h-[280px] w-full ${props.className ?? ""}`}>
      <WalkingPartnerMapInner {...props} meetPoint={meetPoint} />
    </div>
  );
}
