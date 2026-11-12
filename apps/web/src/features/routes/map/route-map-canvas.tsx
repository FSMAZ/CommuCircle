"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";

const LeafletRouteMap = dynamic(
  () =>
    import("@/features/routes/map/leaflet-route-map").then(
      (mod) => mod.LeafletRouteMap,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[280px] items-center justify-center bg-[color-mix(in_srgb,var(--color-brand)_6%,var(--color-bg))] text-[14px] text-[var(--color-fg-muted)]">
        Loading map…
      </div>
    ),
  },
);

import { decodePolylineToLatLng } from "@/features/routes/polyline";
import type { DashboardRoute } from "@/features/driver-dashboard/types";
import type { RouteDraft } from "@/features/routes/types";

import "@/features/routes/map/route-map.css";

function routeToDraft(route: DashboardRoute): RouteDraft {
  return {
    name: route.name ?? "",
    home: {
      address: route.home.address,
      lat: route.home.lat,
      lng: route.home.lng,
      placeId: null,
      radiusMeters: route.home.radiusMeters ?? 250,
      arrivalTime: route.home.arrivalTime ?? null,
    },
    destination: {
      address: route.destination.address,
      lat: route.destination.lat,
      lng: route.destination.lng,
      placeId: null,
      radiusMeters: route.destination.radiusMeters ?? 250,
      arrivalTime: route.destination.arrivalTime ?? null,
    },
    stops: route.stops.map((s) => ({
      clientId: s.id,
      kind: s.kind,
      address: s.address,
      lat: s.lat,
      lng: s.lng,
      placeId: null,
      radiusMeters: s.radiusMeters,
      arrivalTime: s.arrivalTime,
      optional: s.optional,
    })),
    seatsAvailable: route.seatsAvailable,
    routeKind: route.routeKind ?? "fixed",
    scheduleMode: "weekdays",
    scheduleDays: route.scheduleDays,
    encodedPolyline: route.encodedPolyline,
    distanceMeters: route.distanceMeters,
    durationSeconds: route.durationSeconds,
  };
}

export function DashboardLeafletMap({ route }: { route: DashboardRoute }) {
  const draft = routeToDraft(route);
  return (
    <div className="absolute inset-0">
      <LeafletRouteMap
        draft={draft}
        pickMode={null}
        onMapPick={() => undefined}
      />
    </div>
  );
}

export function RouteMapCanvas({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={[
        "relative min-h-[280px] w-full bg-[color-mix(in_srgb,var(--color-brand)_5%,var(--color-bg))]",
        className,
      ].join(" ")}
    >
      {children}
    </div>
  );
}

export { LeafletRouteMap, decodePolylineToLatLng };
