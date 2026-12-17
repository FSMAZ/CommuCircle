"use client";

import dynamic from "next/dynamic";
import { Check } from "lucide-react";

import type { RouteStop } from "@/features/onboarding/corridor-engine";

const CorridorMap = dynamic(
  () =>
    import("@/features/onboarding/corridor-map").then((mod) => mod.CorridorMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-56 items-center justify-center rounded-[22px] bg-[var(--color-bg-elevated)] text-[13px] text-[var(--color-fg-muted)] shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
        Loading map…
      </div>
    ),
  },
);

type CorridorRoutesStepProps = {
  cityName: string;
  allStops: RouteStop[];
  activeStops: RouteStop[];
  enabledViaIds: Set<string>;
  onToggleVia: (id: string) => void;
};

export function CorridorRoutesStep({
  cityName,
  allStops,
  activeStops,
  enabledViaIds,
  onToggleVia,
}: CorridorRoutesStepProps) {
  const start = allStops.find((s) => s.role === "start");
  const end = allStops.find((s) => s.role === "end");
  const vias = allStops.filter((s) => s.role === "via");
  const enabledCount = vias.filter((v) => enabledViaIds.has(v.id)).length;

  return (
    <div className="flex flex-col gap-4">
      <CorridorMap stops={activeStops} />

      <p className="text-[14px] text-[var(--color-fg-muted)]">
        <span className="font-medium text-[var(--color-fg)]">{cityName}</span>
        {" · "}
        <span className="font-medium text-[var(--color-fg)]">
          {start?.name ?? "Start"}
        </span>
        {" → "}
        <span className="font-medium text-[var(--color-fg)]">
          {end?.name ?? "End"}
        </span>
      </p>

      <div className="flex items-center justify-between">
        <p className="text-[13px] font-medium text-[var(--color-fg)]">
          Stops on your route
        </p>
        <p className="text-[12px] text-[var(--color-fg-muted)]">
          {enabledCount}/{vias.length} mid stops · max 10
        </p>
      </div>

      {!vias.length ? (
        <p className="rounded-[18px] bg-[var(--color-bg-elevated)] p-4 text-[13px] text-[var(--color-fg-muted)] shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
          Direct route: no mid stops needed between these two areas.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <StopRow label={`A · ${start?.name ?? "Start"}`} locked checked />
          {vias.map((stop, index) => {
            const on = enabledViaIds.has(stop.id);
            return (
              <button
                key={stop.id}
                type="button"
                onClick={() => onToggleVia(stop.id)}
                className={[
                  "rounded-[16px] px-4 py-3 text-left transition",
                  on
                    ? "bg-[color-mix(in_srgb,var(--color-brand)_10%,transparent)]"
                    : "bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] opacity-55",
                ].join(" ")}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={[
                      "flex size-5 shrink-0 items-center justify-center rounded-[6px]",
                      on
                        ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                        : "bg-[color-mix(in_srgb,var(--color-fg)_12%,transparent)]",
                    ].join(" ")}
                  >
                    {on ? <Check className="size-3.5" /> : null}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-medium text-[var(--color-fg)]">
                      {index + 1}. {stop.name}
                    </p>
                    <p className="text-[11px] text-[var(--color-fg-muted)]">
                      {on ? "On your route" : "Removed. Tap to add back"}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
          <StopRow label={`B · ${end?.name ?? "End"}`} locked checked />
        </div>
      )}

      <p className="text-[12px] leading-relaxed text-[var(--color-fg-muted)]">
        Uncheck any mid stop to drop it from the map path. Start and end stay
        fixed.
      </p>
    </div>
  );
}

function StopRow({
  label,
  locked,
  checked,
}: {
  label: string;
  locked?: boolean;
  checked?: boolean;
}) {
  return (
    <div className="rounded-[16px] bg-[var(--color-bg-elevated)] px-4 py-3 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
      <div className="flex items-center gap-3">
        <span className="flex size-5 shrink-0 items-center justify-center rounded-[6px] bg-[var(--color-brand)] text-[var(--color-on-brand)]">
          {checked ? <Check className="size-3.5" /> : null}
        </span>
        <p className="text-[14px] font-semibold text-[var(--color-fg)]">
          {label}
          {locked ? (
            <span className="ml-2 text-[11px] font-normal text-[var(--color-fg-muted)]">
              fixed
            </span>
          ) : null}
        </p>
      </div>
    </div>
  );
}
