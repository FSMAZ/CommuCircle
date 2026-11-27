"use client";

import { useEffect, useMemo, useState } from "react";

import { MaplibreCorridorMap } from "@/features/map/member-maplibre-map";
import type { RouteStop } from "@/features/onboarding/corridor-engine";
import type { SelectedLocation } from "@/features/location/types";
import { nearestCity } from "@/features/onboarding/pakistan-geo";
import { calculateDrivingRoute } from "@/features/routes/routing-api";
import { decodePolylineToLatLng } from "@/features/routes/polyline";

export type OnboardingViaStop = {
  label: string;
  lat?: number;
  lng?: number;
};

function hasCoords(p: { lat?: number; lng?: number }): p is { lat: number; lng: number } {
  return typeof p.lat === "number" && typeof p.lng === "number";
}

function buildMapStops(
  home: SelectedLocation | null,
  work: SelectedLocation | null,
  vias: OnboardingViaStop[],
): RouteStop[] {
  const out: RouteStop[] = [];
  if (home && hasCoords(home)) {
    out.push({
      id: "start",
      name: home.label,
      lat: home.lat,
      lng: home.lng,
      role: "start",
    });
  }
  vias.forEach((v, i) => {
    if (hasCoords(v)) {
      out.push({
        id: `via-${i}`,
        name: v.label,
        lat: v.lat,
        lng: v.lng,
        role: "via",
      });
    }
  });
  if (work && hasCoords(work)) {
    out.push({
      id: "end",
      name: work.label,
      lat: work.lat,
      lng: work.lng,
      role: "end",
    });
  }
  return out;
}

type OnboardingRouteMapProps = {
  home: SelectedLocation | null;
  work: SelectedLocation | null;
  vias: OnboardingViaStop[];
  /** Dashboard: map expands to fill the panel height. */
  fillHeight?: boolean;
  mapPickEnabled?: boolean;
  onMapPick?: (lat: number, lng: number) => void;
  pickHint?: string;
};

/** Live route preview for onboarding — pins update as locations are picked. */
export function OnboardingRouteMap({
  home,
  work,
  vias,
  fillHeight = false,
  mapPickEnabled = false,
  onMapPick,
  pickHint,
}: OnboardingRouteMapProps) {
  const stops = useMemo(
    () => buildMapStops(home, work, vias),
    [home, work, vias],
  );
  const cityName = useMemo(() => {
    const pin = stops[0];
    if (!pin) return "Karachi";
    return nearestCity(pin.lat, pin.lng)?.name ?? "Karachi";
  }, [stops]);

  const waypoints = useMemo(
    () => stops.map((s) => ({ lat: s.lat, lng: s.lng })),
    [stops],
  );

  const waypointKey = waypoints.map((w) => `${w.lat},${w.lng}`).join("|");

  const [routePath, setRoutePath] = useState<Array<[number, number]> | undefined>(
    undefined,
  );
  const [routing, setRouting] = useState(false);

  useEffect(() => {
    if (waypoints.length < 2) {
      setRoutePath(undefined);
      setRouting(false);
      return;
    }

    let cancelled = false;
    setRouting(true);
    const timer = window.setTimeout(() => {
      void calculateDrivingRoute(waypoints)
        .then((result) => {
          if (cancelled) return;
          if (result.encodedPolyline) {
            setRoutePath(decodePolylineToLatLng(result.encodedPolyline));
          } else {
            setRoutePath(undefined);
          }
        })
        .catch(() => {
          if (!cancelled) setRoutePath(undefined);
        })
        .finally(() => {
          if (!cancelled) setRouting(false);
        });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [waypointKey, waypoints]);

  const mapClass = fillHeight
    ? "!h-full min-h-0 flex-1 md:!h-full"
    : "h-[220px] sm:h-[260px] md:h-[320px] !min-h-0 rounded-[16px] overflow-hidden";
  const statusClass = fillHeight
    ? "shrink-0 text-center text-[11px] text-[var(--color-fg-muted)]"
    : "text-center text-[12px] text-[var(--color-fg-muted)]";

  return (
    <div
      className={
        fillHeight
          ? "relative z-0 flex h-full min-h-0 w-full flex-col gap-1.5"
          : "relative z-0 flex flex-col gap-2"
      }
    >
      <MaplibreCorridorMap
        stops={stops}
        routePath={routePath}
        className={mapClass}
        mapPickEnabled={mapPickEnabled}
        onMapPick={onMapPick}
        cityId={stops[0] ? nearestCity(stops[0].lat, stops[0].lng)?.id : null}
        emptyLabel={
          mapPickEnabled
            ? "Tap anywhere on the map to drop your pin"
            : undefined
        }
      />
      {pickHint ? (
        <p className={`${statusClass} font-medium text-[var(--color-brand)]`}>
          {pickHint}
        </p>
      ) : routing ? (
        <p className={statusClass}>Drawing your route…</p>
      ) : routePath && routePath.length >= 2 ? (
        <p className={statusClass}>This route follows the roads.</p>
      ) : stops.length >= 2 ? (
        <p className={statusClass}>Road route is not ready, so this line is only a guide.</p>
      ) : stops.length === 1 ? (
        <p className={statusClass}>Add your end destination to see the full route.</p>
      ) : mapPickEnabled ? (
        <p className={statusClass}>{cityName} map ready. Tap to place your pin.</p>
      ) : null}
    </div>
  );
}
