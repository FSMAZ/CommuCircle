"use client";

import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";

import type { CityId } from "@/features/onboarding/pakistan-geo";
import { LocationSearchField } from "@/features/routes/map/location-search-field";
import type { DraftStop, PlacePoint } from "@/features/routes/types";

type StopListProps = {
  home: PlacePoint | null;
  destination: PlacePoint | null;
  stops: DraftStop[];
  sharedCityId?: CityId | null;
  onUpdateHome: (patch: Partial<PlacePoint>) => void;
  onUpdateDestination: (patch: Partial<PlacePoint>) => void;
  onReplaceHome?: (place: PlacePoint) => void;
  onReplaceDestination?: (place: PlacePoint) => void;
  onUpdateStop: (clientId: string, patch: Partial<DraftStop>) => void;
  onReplaceStop?: (clientId: string, place: PlacePoint) => void;
  onRemoveStop: (clientId: string) => void;
  onMoveStop: (clientId: string, direction: -1 | 1) => void;
};

export function StopList({
  home,
  destination,
  stops,
  sharedCityId = null,
  onUpdateHome,
  onUpdateDestination,
  onReplaceHome,
  onReplaceDestination,
  onUpdateStop,
  onReplaceStop,
  onRemoveStop,
  onMoveStop,
}: StopListProps) {
  return (
    <div className="flex flex-col gap-3">
      {home ? (
        <AnchorCard
          title="Start"
          place={home}
          sharedCityId={sharedCityId}
          onChange={onUpdateHome}
          onReplace={onReplaceHome}
        />
      ) : (
        <EmptyHint text="Set your start location above or tap the map." />
      )}

      {stops.map((stop, index) => {
        return (
          <div
            key={stop.clientId}
            className="rounded-[18px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold tracking-[0.08em] text-[var(--color-brand)] uppercase">
                  Stop {index + 1}
                </p>
                <p className="mt-1 truncate text-[14px] font-medium text-[var(--color-fg)]">
                  {stop.address}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <IconButton
                  label="Move up"
                  disabled={index === 0}
                  onClick={() => onMoveStop(stop.clientId, -1)}
                >
                  <ChevronUp className="size-4" />
                </IconButton>
                <IconButton
                  label="Move down"
                  disabled={index === stops.length - 1}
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

            <div className="mt-3">
              <LocationSearchField
                id={`stop-loc-${stop.clientId}`}
                label="Change this stop"
                placeholder="Search area or city…"
                selectedLabel={stop.address}
                sharedCityId={sharedCityId}
                onPlace={(place) => {
                  if (onReplaceStop) onReplaceStop(stop.clientId, place);
                  else
                    onUpdateStop(stop.clientId, {
                      address: place.address,
                      lat: place.lat,
                      lng: place.lng,
                      placeId: place.placeId ?? null,
                    });
                }}
              />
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
          title="End"
          place={destination}
          sharedCityId={sharedCityId}
          onChange={onUpdateDestination}
          onReplace={onReplaceDestination}
        />
      ) : (
        <EmptyHint text="Set your end location to generate the route." />
      )}
    </div>
  );
}

function AnchorCard({
  title,
  place,
  sharedCityId,
  onChange,
  onReplace,
}: {
  title: string;
  place: PlacePoint;
  sharedCityId: CityId | null;
  onChange: (patch: Partial<PlacePoint>) => void;
  onReplace?: (place: PlacePoint) => void;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <div className="rounded-[18px] bg-[color-mix(in_srgb,var(--color-brand)_8%,transparent)] p-4">
      <p className="text-[13px] font-semibold tracking-[0.08em] text-[var(--color-brand)] uppercase">
        {title}
      </p>
      <p className="mt-1 text-[14px] font-medium text-[var(--color-fg)]">
        {place.address}
      </p>
      {onReplace ? (
        <>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="mt-2 text-[12px] font-semibold text-[var(--color-brand)]"
          >
            {editing ? "Done" : "Change location"}
          </button>
          {editing ? (
            <div className="mt-2">
              <LocationSearchField
                id={`anchor-${title.toLowerCase()}`}
                label={`New ${title.toLowerCase()} location`}
                selectedLabel={place.address}
                sharedCityId={sharedCityId}
                onPlace={(next) => {
                  onReplace(next);
                  setEditing(false);
                }}
              />
            </div>
          ) : null}
        </>
      ) : null}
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
          aria-label={`Pickup radius, ${place.radiusMeters} metres`}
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
          onChange={(e) => onChange({ arrivalTime: e.target.value || null })}
          className="h-11 w-full rounded-[14px] bg-[var(--color-bg-elevated)] px-3 text-[14px] text-[var(--color-fg)] ring-1 ring-[var(--color-border)] outline-none focus:ring-2 focus:ring-[var(--cc-color-3)]"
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
