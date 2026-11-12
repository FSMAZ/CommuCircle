"use client";

import { Plus } from "lucide-react";
import { useCallback, useState } from "react";

import type { CityId } from "@/features/onboarding/pakistan-geo";
import { RouteLocationField } from "@/features/routes/map/route-location-field";
import type { DraftStop, PlacePoint } from "@/features/routes/types";

export type MapPickTarget =
  | { kind: "home" }
  | { kind: "destination" }
  | { kind: "stop"; clientId: string };

type RouteBuilderPanelProps = {
  home: PlacePoint | null;
  destination: PlacePoint | null;
  stops: DraftStop[];
  sharedCityId?: CityId | null;
  pickTarget: MapPickTarget | null;
  distanceLabel?: string | null;
  durationLabel?: string | null;
  followsRoads?: boolean;
  onHomeChange: (place: PlacePoint) => void;
  onDestinationChange: (place: PlacePoint) => void;
  onClearHome?: () => void;
  onClearDestination?: () => void;
  onStopChange: (clientId: string, place: PlacePoint) => void;
  onAddStop: () => void;
  onRemoveStop: (clientId: string) => void;
  onReorderStop: (fromIndex: number, toIndex: number) => void;
  onPickTarget: (target: MapPickTarget | null) => void;
};

export function RouteBuilderPanel({
  home,
  destination,
  stops,
  sharedCityId = null,
  pickTarget,
  distanceLabel,
  durationLabel,
  followsRoads = true,
  onHomeChange,
  onDestinationChange,
  onClearHome,
  onClearDestination,
  onStopChange,
  onAddStop,
  onRemoveStop,
  onReorderStop,
  onPickTarget,
}: RouteBuilderPanelProps) {
  const [dragId, setDragId] = useState<string | null>(null);

  const togglePick = useCallback(
    (target: MapPickTarget) => {
      const same =
        pickTarget?.kind === target.kind &&
        (target.kind !== "stop" ||
          (pickTarget.kind === "stop" &&
            target.kind === "stop" &&
            pickTarget.clientId === target.clientId));
      onPickTarget(same ? null : target);
    },
    [onPickTarget, pickTarget],
  );

  const handleDropOn = useCallback(
    (targetIndex: number) => {
      if (!dragId) return;
      const fromIndex = stops.findIndex((s) => s.clientId === dragId);
      if (fromIndex < 0 || fromIndex === targetIndex) return;
      onReorderStop(fromIndex, targetIndex);
      setDragId(null);
    },
    [dragId, onReorderStop, stops],
  );

  return (
    <div className="flex flex-col gap-2.5">
      <RouteLocationField
        id="route-start"
        label="Start"
        value={home}
        placeholder="Where you leave · e.g. Malir Cantt, Karachi"
        pickActive={pickTarget?.kind === "home"}
        onChange={onHomeChange}
        onClear={onClearHome}
        showSave
        onPickOnMap={() => togglePick({ kind: "home" })}
      />

      {stops.map((stop, index) => (
        <div
          key={stop.clientId}
          className={[
            "rounded-[12px] transition",
            dragId === stop.clientId ? "opacity-60" : "",
          ].join(" ")}
          onDragOver={(event) => event.preventDefault()}
          onDrop={() => handleDropOn(index)}
        >
          <RouteLocationField
            id={`route-stop-${stop.clientId}`}
            label={`Stop ${index + 1}`}
            value={stop.address.trim() ? stop : null}
            placeholder={
              destination
                ? "Search a stop in the same city"
                : "Set destination first, then add stops"
            }
            sharedCityId={destination ? sharedCityId : null}
            dragHandle
            pickActive={
              pickTarget?.kind === "stop" &&
              pickTarget.clientId === stop.clientId
            }
            onDragStart={() => setDragId(stop.clientId)}
            onDrop={() => handleDropOn(index)}
            onChange={(place) => onStopChange(stop.clientId, place)}
            onPickOnMap={() =>
              togglePick({ kind: "stop", clientId: stop.clientId })
            }
            onRemove={() => onRemoveStop(stop.clientId)}
          />
        </div>
      ))}

      <button
        type="button"
        onClick={onAddStop}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[14px] border border-dashed border-[color-mix(in_srgb,var(--color-brand)_35%,transparent)] bg-[color-mix(in_srgb,var(--color-brand)_6%,transparent)] text-[13px] font-semibold text-[var(--color-brand)] transition hover:bg-[color-mix(in_srgb,var(--color-brand)_10%,transparent)]"
      >
        <Plus className="size-4" />
        Add stop
      </button>

      <RouteLocationField
        id="route-destination"
        label="Destination"
        value={destination}
        placeholder="Where you arrive · e.g. Jail Chowrangi, Karachi"
        pickActive={pickTarget?.kind === "destination"}
        onChange={onDestinationChange}
        onClear={onClearDestination}
        showSave
        onPickOnMap={() => togglePick({ kind: "destination" })}
      />

      {home && destination ? (
        <div className="rounded-[14px] bg-[color-mix(in_srgb,var(--color-brand)_8%,transparent)] px-3.5 py-3">
          {distanceLabel || durationLabel ? (
            <p className="text-[14px] font-semibold text-[var(--color-fg)]">
              {distanceLabel}
              {distanceLabel && durationLabel ? " · " : ""}
              {durationLabel}
            </p>
          ) : (
            <p className="text-[13px] text-[var(--color-fg-muted)]">
              Calculating route…
            </p>
          )}
          <p className="mt-1 text-[11px] text-[var(--color-fg-muted)]">
            {followsRoads
              ? "The green line follows the driving roads between these places."
              : "Road route is not ready, so this line is only a guide."}
          </p>
        </div>
      ) : (
        <p className="rounded-[14px] border border-dashed border-[color-mix(in_srgb,var(--color-fg)_14%,transparent)] px-3.5 py-3 text-[12px] text-[var(--color-fg-muted)]">
          Set start and destination to draw your corridor on the map.
        </p>
      )}
    </div>
  );
}
