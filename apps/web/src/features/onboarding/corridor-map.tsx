"use client";

import L from "leaflet";
import {
  MapContainer,
  Marker,
  Polyline,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { useEffect, useMemo } from "react";

import type { RouteStop } from "@/features/onboarding/corridor-engine";
import { MapInvalidateSize } from "@/features/routes/map/leaflet-map-utils";
import { ProfessionalBasemapLayers } from "@/features/routes/map/professional-basemap-layers";
import {
  LEAFLET_MAP_OPTIONS,
  mapDotIcon,
  mapEndpointIcon,
  roadRouteStyle,
} from "@/features/routes/map/leaflet-map-shared";

import "leaflet/dist/leaflet.css";
import "@/features/routes/map/route-map.css";

type CorridorMapProps = {
  stops: RouteStop[];
  /** OSRM / road-following path. Falls back to straight segments between stops. */
  routePath?: Array<[number, number]>;
  className?: string;
  emptyLabel?: string;
  /** When true, clicking the map calls onMapPick. */
  mapPickEnabled?: boolean;
  onMapPick?: (lat: number, lng: number) => void;
};

function MapPickHandler({
  enabled,
  onPick,
}: {
  enabled: boolean;
  onPick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(event) {
      if (!enabled) return;
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function FitStops({ stops }: { stops: RouteStop[] }) {
  const map = useMap();
  useEffect(() => {
    if (stops.length < 1) return;
    const points = stops.map((s) => [s.lat, s.lng] as [number, number]);
    if (points.length === 1) {
      map.setView(points[0]!, 13);
      return;
    }
    map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 14 });
  }, [map, stops]);
  return null;
}

function stopIcon(role: RouteStop["role"], viaIndex: number) {
  if (role === "start") return mapEndpointIcon("start");
  if (role === "end") return mapEndpointIcon("end");
  return mapDotIcon("#64748b", 10, true);
}

/** Leaflet corridor preview — pins + green route line (road or straight). */
export function CorridorMap({
  stops,
  routePath,
  className,
  emptyLabel = "Pick start and destination to preview the route",
  mapPickEnabled = false,
  onMapPick,
}: CorridorMapProps) {
  const fallbackPath = useMemo(
    () => stops.map((s) => [s.lat, s.lng] as [number, number]),
    [stops],
  );
  const path =
    routePath && routePath.length >= 2 ? routePath : fallbackPath;
  const styles = roadRouteStyle();

  const pickActive = mapPickEnabled && Boolean(onMapPick);
  const defaultCenter: [number, number] = [24.8607, 67.0011];

  if (!stops.length && !pickActive) {
    return (
      <div
        className={`flex h-56 items-center justify-center rounded-[22px] bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] text-[13px] text-[var(--color-fg-muted)] md:h-64 ${className ?? ""}`}
      >
        {emptyLabel}
      </div>
    );
  }

  const center: [number, number] =
    stops.length > 0 ? [stops[0]!.lat, stops[0]!.lng] : defaultCenter;

  return (
    <div
      className={`relative h-56 overflow-hidden rounded-[22px] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] md:h-64 ${pickActive ? "cursor-crosshair" : ""} ${className ?? ""}`}
    >
      <MapContainer
        center={center}
        zoom={stops.length ? 11 : 10}
        scrollWheelZoom={false}
        className="cc-route-map h-full w-full"
        {...LEAFLET_MAP_OPTIONS}
      >
        <ProfessionalBasemapLayers />
        <MapInvalidateSize />
        {pickActive ? (
          <MapPickHandler enabled onPick={onMapPick!} />
        ) : null}
        <FitStops stops={stops} />
        {path.length > 1 ? (
          <>
            <Polyline positions={path} pathOptions={styles.casing} />
            <Polyline positions={path} pathOptions={styles.line} />
          </>
        ) : null}
        {stops.map((s, i) => {
          const viaIndex =
            stops.slice(0, i).filter((x) => x.role === "via").length + 1;
          return (
            <Marker
              key={s.id}
              position={[s.lat, s.lng]}
              icon={stopIcon(s.role, viaIndex)}
            />
          );
        })}
      </MapContainer>
    </div>
  );
}
