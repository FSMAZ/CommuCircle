"use client";

import { Button } from "@commucircle/ui";
import { CalendarDays, MapPinned, Plus } from "lucide-react";

type RouteCreateActionsProps = {
  onBuild: (kind: "fixed" | "custom") => void;
  /** Tighter layout for schedule rail column */
  variant?: "default" | "compact";
};

export function RouteCreateActions({
  onBuild,
  variant = "default",
}: RouteCreateActionsProps) {
  if (variant === "compact") {
    return (
      <div className="flex w-full min-w-0 flex-col gap-2">
        <Button
          type="button"
          size="sm"
          className="h-auto min-h-[44px] w-full min-w-0 justify-start gap-2 px-3 py-2.5 text-left"
          onClick={() => onBuild("fixed")}
        >
          <CalendarDays className="size-4 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold">
              New schedule
            </span>
            <span className="block truncate text-[10px] font-normal opacity-90">
              Weekly commute route
            </span>
          </span>
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-auto min-h-[44px] w-full min-w-0 justify-start gap-2 border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] px-3 py-2.5 text-left"
          onClick={() => onBuild("custom")}
        >
          <MapPinned className="size-4 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold">
              Custom route
            </span>
            <span className="block truncate text-[10px] font-normal text-[var(--color-fg-muted)]">
              One-off trip
            </span>
          </span>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <button
        type="button"
        onClick={() => onBuild("fixed")}
        className="flex w-full min-w-0 items-start gap-3 rounded-[18px] bg-[var(--color-brand)] px-4 py-3.5 text-left text-[var(--color-on-brand)] shadow-sm transition hover:opacity-95"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-white/15">
          <CalendarDays className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[15px] font-semibold">
            <Plus className="size-3.5" />
            New scheduled route
          </span>
          <span className="mt-0.5 block text-[12px] opacity-90">
            Set home → work on the map with weekly days & times.
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={() => onBuild("custom")}
        className="flex w-full min-w-0 items-start gap-3 rounded-[18px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[var(--color-bg)] px-4 py-3.5 text-left shadow-sm transition hover:bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)]"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] text-[var(--color-brand)]">
          <MapPinned className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--color-fg)]">
            <Plus className="size-3.5 text-[var(--color-brand)]" />
            New custom route
          </span>
          <span className="mt-0.5 block text-[12px] text-[var(--color-fg-muted)]">
            One-time trip — different stops or days, no weekly repeat.
          </span>
        </span>
      </button>
    </div>
  );
}
