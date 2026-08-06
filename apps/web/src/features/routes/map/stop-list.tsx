"use client";

import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import type { ReactNode } from "react";

import type { DraftStop, PlacePoint } from "@/features/routes/types";

type StopListProps = {
  home: PlacePoint | null;
  destination: PlacePoint | null;
  stops: DraftStop[];
  onUpdateHome: (patch: Partial<PlacePoint>) => void;
  onUpdateDestination: (patch: Partial<PlacePoint>) => void;
  onUpdateStop: (clientId: string, patch: Partial<DraftStop>) => void;
  onRemoveStop: (clientId: string) => void;
  onMoveStop: (clientId: string, direction: -1 | 1) => void;
};

export function StopList({
  home,
  destination,
  stops,
  onUpdateHome,
  onUpdateDestination,
  onUpdateStop,
  onRemoveStop,
  onMoveStop,
}: StopListProps) {
  return (
    <div className="flex flex-col gap-3">
      {home ? (
        <AnchorCard
          title="Home"
          place={home}
          onChange={onUpdateHome}
        />
      ) : (
        <EmptyHint text="Set your home location above or tap the map." />
      )}

      {stops.map((stop, index) => {
        const sameKind = stops.filter((s) => s.kind === stop.kind);
        const kindIndex = sameKind.findIndex((s) => s.clientId === stop.clientId);
        return (
          <div
            key={stop.clientId}
            className="rounded-[18px] bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[var(--color-brand)]">
                  {stop.kind === "pickup" ? "Pickup" : "Drop-off"}{" "}
                  {kindIndex + 1}
                </p>
                <p className="mt-1 text-[14px] font-medium text-[var(--color-fg)]">
                  {stop.address}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <IconButton
                  label="Move up"
                  disabled={index === 0 || stops[index - 1]?.kind !== stop.kind}
                  onClick={() => onMoveStop(stop.clientId, -1)}
                >
                  <ChevronUp className="size-4" />
                </IconButton>
                <IconButton
                  label="Move down"
                  disabled={
                    index === stops.length - 1 ||
                    stops[index + 1]?.kind !== stop.kind
                  }
                  onClick={() => onMoveStop(stop.clientId, 1)}
                >
                  <ChevronDown className="size-4" />
                </IconButton>
                <IconButton
                  label="Remove stop"
                  onClick={() => onRemoveStop(stop.clientId)}
                >
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
            </div>
            <StopFields
              place={stop}
              onChange={(patch) => onUpdateStop(stop.clientId, patch)}
            />
            {stop.kind === "dropoff" ? (
              <label className="mt-3 flex min-h-12 items-center gap-3 text-[14px] text-[var(--color-fg)]">
                <input
                  type="checkbox"
                  checked={stop.optional}
                  onChange={(e) =>
                    onUpdateStop(stop.clientId, { optional: e.target.checked })
                  }
                  className="size-5 accent-[var(--color-brand)]"
                />
                Optional drop-off
              </label>
            ) : null}
          </div>
        );
      })}

      {destination ? (
        <AnchorCard
          title="Destination"
          place={destination}
          onChange={onUpdateDestination}
        />
      ) : (
        <EmptyHint text="Set your destination to generate the route." />
      )}
    </div>
  );
}

function AnchorCard({
  title,
  place,
  onChange,
}: {
  title: string;
  place: PlacePoint;
  onChange: (patch: Partial<PlacePoint>) => void;
}) {
  return (
    <div className="rounded-[18px] bg-[color-mix(in_srgb,var(--color-brand)_8%,transparent)] p-4">
      <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[var(--color-brand)]">
        {title}
      </p>
      <p className="mt-1 text-[14px] font-medium text-[var(--color-fg)]">
        {place.address}
      </p>
      <StopFields place={place} onChange={onChange} />
    </div>
  );
}

function StopFields({
  place,
  onChange,
}: {
  place: PlacePoint;
  onChange: (patch: Partial<PlacePoint>) => void;
}) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-3">
      <div>
        <label className="mb-1 block text-[12px] text-[var(--color-fg-muted)]">
          Radius {place.radiusMeters}m
        </label>
        <input
          type="range"
          min={100}
          max={800}
          step={50}
          value={place.radiusMeters}
          onChange={(e) => onChange({ radiusMeters: Number(e.target.value) })}
          className="w-full accent-[var(--color-brand)]"
        />
      </div>
      <div>
        <label className="mb-1 block text-[12px] text-[var(--color-fg-muted)]">
          Arrival
        </label>
        <input
          type="time"
          value={place.arrivalTime ?? ""}
          onChange={(e) =>
            onChange({ arrivalTime: e.target.value || null })
          }
          className="h-11 w-full rounded-[14px] bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3 text-[14px] text-[var(--color-fg)] outline-none focus:shadow-[0_0_0_1.5px_var(--color-brand)]"
        />
      </div>
    </div>
  );
}

function EmptyHint({ text }: { text: string }) {
  return (
    <p className="rounded-[18px] border border-dashed border-[color-mix(in_srgb,var(--color-fg)_14%,transparent)] px-4 py-5 text-[13px] text-[var(--color-fg-muted)]">
      {text}
    </p>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-10 items-center justify-center rounded-full text-[var(--color-fg)] transition enabled:hover:bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] disabled:opacity-30"
    >
      {children}
    </button>
  );
}
