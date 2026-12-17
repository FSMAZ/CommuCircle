"use client";

import { Clock3, Home as HomeIcon, MapPin, Plus, Ruler } from "lucide-react";
import { useCallback, useState, type ReactNode } from "react";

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
    <div className="flex flex-col gap-3">
      <div className="relative flex flex-col gap-2.5">
        {/* Timeline rail joining start, stops and destination */}
        <span
          aria-hidden
          className="absolute top-9 bottom-9 left-[13px] w-0 border-l-2 border-dashed border-[color-mix(in_srgb,var(--cc-color-3)_45%,transparent)]"
        />
        <TimelineRow marker="start">
          <RouteLocationField
            id="route-start"
            label="Start"
            value={home}
            placeholder="Where you leave · e.g. Malir Cantt, Karachi"
            pickActive={pickTarget?.kind === "home"}
            onChange={onHomeChange}
            onClear={onClearHome}
            onPickOnMap={() => togglePick({ kind: "home" })}
          />
        </TimelineRow>

        {stops.map((stop, index) => (
          <TimelineRow key={stop.clientId} marker="stop">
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
          </TimelineRow>
        ))}

        <TimelineRow marker="add">
          <button
            type="button"
            onClick={onAddStop}
            className="group inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[14px] border border-dashed border-[color-mix(in_srgb,var(--cc-color-3)_45%,transparent)] bg-[color-mix(in_srgb,var(--cc-color-2)_10%,transparent)] text-[13px] font-semibold text-[var(--cc-color-3)] transition hover:bg-[color-mix(in_srgb,var(--cc-color-2)_20%,transparent)]"
          >
            <Plus className="size-4 transition-transform group-hover:rotate-90" />
            Add a stop
          </button>
        </TimelineRow>

        <TimelineRow marker="end">
          <RouteLocationField
            id="route-destination"
            label="Destination"
            value={destination}
            placeholder="Where you arrive · e.g. Jail Chowrangi, Karachi"
            pickActive={pickTarget?.kind === "destination"}
            onChange={onDestinationChange}
            onClear={onClearDestination}
            onPickOnMap={() => togglePick({ kind: "destination" })}
          />
        </TimelineRow>
      </div>

      {home && destination ? (
        <div className="rounded-[16px] bg-[var(--color-bg-elevated)] px-3.5 py-3 shadow-[0_12px_28px_-24px_rgba(2,40,24,0.6)] ring-1 ring-[var(--color-border)]">
          {distanceLabel || durationLabel ? (
            <dl className="grid grid-cols-2 divide-x divide-[var(--color-border)]">
              <div className="pr-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
                  <Ruler className="size-3.5 text-[var(--cc-color-3)]" />
                  Distance
                </dt>
                <dd className="mt-0.5 font-[family-name:var(--font-display)] text-[17px] font-bold text-[var(--cc-color-1)] tabular-nums">
                  {distanceLabel || "—"}
                </dd>
              </div>
              <div className="pl-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
                  <Clock3 className="size-3.5 text-[var(--cc-color-3)]" />
                  Drive time
                </dt>
                <dd className="mt-0.5 font-[family-name:var(--font-display)] text-[17px] font-bold text-[var(--cc-color-1)] tabular-nums">
                  {durationLabel || "—"}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="flex items-center gap-2 text-[13px] text-[var(--color-fg-muted)]">
              <span className="size-3 animate-spin rounded-full border-2 border-[var(--cc-color-3)] border-t-transparent" />
              Working out the road…
            </p>
          )}
          <p className="mt-2 border-t border-[var(--color-border)] pt-2 text-[11.5px] text-[var(--color-fg-muted)]">
            {followsRoads
              ? "The green line follows the driving roads between these places."
              : "Road route is not ready, so this line is only a guide."}
          </p>
        </div>
      ) : (
        <p className="rounded-[14px] border border-dashed border-[var(--color-border-strong)] px-3.5 py-3 text-[12.5px] text-[var(--color-fg-muted)]">
          Add where you start and where you finish, and we&apos;ll draw the road
          on the map.
        </p>
      )}
    </div>
  );
}

/** Marker column for one row of the route timeline. */
function TimelineRow({
  marker,
  children,
}: {
  marker: "start" | "stop" | "add" | "end";
  children: ReactNode;
}) {
  return (
    <div className="relative flex items-start gap-2.5">
      <span
        className={[
          "relative z-10 grid size-7 shrink-0 place-items-center",
          marker === "add" ? "mt-2" : "mt-7",
        ].join(" ")}
      >
        {marker === "start" ? (
          <span className="grid size-7 place-items-center rounded-full bg-[var(--cc-color-3)] text-white shadow-[0_6px_14px_-6px_rgba(0,158,70,0.9)]">
            <HomeIcon className="size-3.5" />
          </span>
        ) : marker === "end" ? (
          <span className="grid size-7 place-items-center rounded-full bg-[var(--cc-color-1)] text-white shadow-[0_6px_14px_-6px_rgba(2,88,51,0.9)]">
            <MapPin className="size-3.5" />
          </span>
        ) : marker === "stop" ? (
          <span className="size-3.5 rounded-full bg-[var(--color-bg-elevated)] ring-[3px] ring-[var(--cc-color-3)]" />
        ) : (
          <span className="size-2.5 rounded-full bg-[color-mix(in_srgb,var(--cc-color-3)_45%,transparent)]" />
        )}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
