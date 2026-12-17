"use client";

import {
  buildRouteFareTable,
  formatPkr,
  type RouteFareTable,
  type VehicleFuelProfile,
} from "@/lib/commute-pricing";
import type { DraftStop, PlacePoint } from "@/features/routes/types";

type RouteFarePanelProps = {
  home: PlacePoint | null;
  destination: PlacePoint | null;
  stops: DraftStop[];
  vehicle?: VehicleFuelProfile | null;
};

export function RouteFarePanel({
  home,
  destination,
  stops,
  vehicle = null,
}: RouteFarePanelProps) {
  if (!home || !destination) {
    return (
      <p className="rounded-[18px] border border-dashed border-[color-mix(in_srgb,var(--color-fg)_14%,transparent)] px-4 py-4 text-[13px] text-[var(--color-fg-muted)]">
        Set home and destination to see platform petrol fares stop by stop.
      </p>
    );
  }

  const table = buildRouteFareTable({
    home: { ...home, address: home.address },
    destination: { ...destination, address: destination.address },
    stops: stops.map((s) => ({
      id: s.clientId,
      address: s.address,
      lat: s.lat,
      lng: s.lng,
      kind: s.kind,
    })),
    vehicle,
  });

  if (!table) return null;

  return <FareTableView table={table} />;
}

function FareTableView({ table }: { table: RouteFareTable }) {
  return (
    <div className="rounded-[20px] bg-[color-mix(in_srgb,var(--color-brand)_8%,transparent)] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] font-semibold tracking-[0.1em] text-[var(--color-brand)] uppercase">
            Corridor estimate
          </p>
          <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
            Approximate stop table from verified petrol{" "}
            {formatPkr(Math.round(table.petrolPkrPerLiter))}
            /L fallback · ~{table.perKmPkr}/km per seat +{" "}
            {formatPkr(table.baseBoardingPkr)} boarding · not a locked offer
          </p>
        </div>
        <div className="text-right">
          <p className="font-[family-name:var(--font-display)] text-[1.25rem] font-extrabold text-[var(--cc-color-1)]">
            {formatPkr(table.fullRouteFarePkr)}
          </p>
          <p className="text-[11px] text-[var(--color-fg-muted)]">
            full corridor · {table.totalDistanceKm.toFixed(1)} km
          </p>
        </div>
      </div>

      <p className="mt-4 text-[12px] font-semibold tracking-[0.08em] text-[var(--color-fg-muted)] uppercase">
        Stop → destination
      </p>
      <ul className="mt-2 flex flex-col gap-1.5">
        {table.toDestination.map((row) => (
          <li
            key={row.fromId}
            className="flex items-center justify-between gap-3 rounded-[12px] bg-[color-mix(in_srgb,var(--color-bg)_70%,transparent)] px-3 py-2.5"
          >
            <span className="min-w-0 truncate text-[13px] text-[var(--color-fg)]">
              {row.fromLabel}
              <span className="text-[var(--color-fg-muted)]"> → end</span>
            </span>
            <span className="shrink-0 text-[13px] font-semibold text-[var(--color-brand)]">
              {formatPkr(row.farePkr)}
              <span className="ml-1.5 font-normal text-[var(--color-fg-muted)]">
                · {row.distanceKm.toFixed(1)} km
              </span>
            </span>
          </li>
        ))}
      </ul>

      {table.segments.length > 1 ? (
        <>
          <p className="mt-4 text-[12px] font-semibold tracking-[0.08em] text-[var(--color-fg-muted)] uppercase">
            Segment (stop to next)
          </p>
          <ul className="mt-2 flex flex-col gap-1">
            {table.segments.map((seg) => (
              <li
                key={`${seg.fromId}-${seg.toId}`}
                className="flex items-center justify-between gap-2 px-1 py-1 text-[12px] text-[var(--color-fg-muted)]"
              >
                <span className="min-w-0 truncate">
                  {seg.fromLabel} → {seg.toLabel}
                </span>
                <span className="shrink-0 font-medium text-[var(--color-fg)]">
                  {formatPkr(seg.farePkr)}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <p className="mt-3 text-[11px] leading-relaxed text-[var(--color-fg-muted)]">
        Seat-seekers see the same fare for their pickup → drop. Further along
        the corridor costs more; shorter hops cost less. Rates are
        platform-fixed.
      </p>
    </div>
  );
}
