"use client";

import { useMemo, type ComponentProps } from "react";

import type { GoogleDashboardMap } from "@/features/map/google/google-dashboard-map";
import { MaplibreCanvas } from "@/features/map/maplibre/maplibre-canvas";
import { MaplibreControls } from "@/features/map/maplibre/maplibre-controls";
import {
  FitBounds,
  LineLayer,
  PinMarker,
} from "@/features/map/maplibre/maplibre-layers";
import { decodePolyline } from "@/features/map/polyline";
import { DEFAULT_MAP_CENTER, type LatLng } from "@/features/map/types";

type DashboardMapProps = ComponentProps<typeof GoogleDashboardMap>;

/**
 * MapLibre driver dashboard map. Same contract as `GoogleDashboardMap`:
 * route pins, accepted riders' stops and the stored route polyline
 * (straight-line fallback). No traffic layer.
 */
export function MaplibreDashboardMap({ route, accepted }: DashboardMapProps) {
  const center = useMemo(() => {
    if (route) return { lat: route.home.lat, lng: route.home.lng };
    return DEFAULT_MAP_CENTER;
  }, [route]);

  const path = useMemo<LatLng[] | null>(() => {
    if (!route) return null;
    if (route.encodedPolyline) {
      try {
        return decodePolyline(route.encodedPolyline);
      } catch {
        // fall through to straight path
      }
    }
    return [
      { lat: route.home.lat, lng: route.home.lng },
      ...route.stops.map((s) => ({ lat: s.lat, lng: s.lng })),
      { lat: route.destination.lat, lng: route.destination.lng },
    ];
  }, [route]);

  const fitPoints = useMemo(() => {
    if (!route) return [];
    return [
      route.home,
      route.destination,
      ...route.stops,
      ...accepted.map((r) => r.stop),
    ].map((p) => ({ lat: p.lat, lng: p.lng }));
  }, [route, accepted]);

  return (
    <MaplibreCanvas
      className="h-full w-full"
      defaultCenter={center}
      defaultGoogleZoom={12}
    >
      {path ? (
        <LineLayer path={path} color="#0F5C4C" width={5} opacity={0.85} />
      ) : null}
      {route ? (
        <>
          <PinMarker
            position={route.home}
            label="H"
            title="Home"
            color="#0F5C4C"
            scale={13}
            fontSize={10}
          />
          {route.stops.map((s, i) => (
            <PinMarker
              key={`${s.lat},${s.lng},${i}`}
              position={s}
              label={s.kind === "pickup" ? String(i + 1) : "D"}
              title={s.kind === "pickup" ? `Pickup ${i + 1}` : "Drop-off"}
              color={s.kind === "pickup" ? "#C45C26" : "#3B6B9A"}
              fontSize={10}
            />
          ))}
          <PinMarker
            position={route.destination}
            label="W"
            title="Destination"
            color="#0F5C4C"
            scale={13}
            fontSize={10}
          />
          {accepted.map((r, i) => (
            <PinMarker
              key={`${r.stop.lat},${r.stop.lng},${i}`}
              position={r.stop}
              label="R"
              title="Accepted rider pickup"
              color="#1D4ED8"
              scale={10}
              fontSize={10}
            />
          ))}
        </>
      ) : null}
      <FitBounds points={fitPoints} padding={64} />
      <MaplibreControls className="absolute bottom-3 right-3 z-20" />
    </MaplibreCanvas>
  );
}
