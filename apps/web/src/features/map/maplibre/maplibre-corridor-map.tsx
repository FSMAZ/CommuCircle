"use client";

import { useMemo } from "react";

import { MaplibreCanvas } from "@/features/map/maplibre/maplibre-canvas";
import {
  FitBounds,
  LineLayer,
  PinMarker,
} from "@/features/map/maplibre/maplibre-layers";
import type { RouteStop } from "@/features/onboarding/corridor-engine";

/** MapLibre onboarding corridor preview: markers + straight polyline. */
export function MaplibreCorridorMap({ stops }: { stops: RouteStop[] }) {
  const path = useMemo(
    () => stops.map((s) => ({ lat: s.lat, lng: s.lng })),
    [stops],
  );
  const drawable = stops.length >= 2; // same guard as the Google preview

  return (
    <MaplibreCanvas
      className="h-full w-full"
      defaultCenter={{ lat: stops[0]!.lat, lng: stops[0]!.lng }}
      defaultGoogleZoom={11}
    >
      {drawable ? (
        <>
          <LineLayer path={path} color="#0F5C4C" width={5} opacity={0.85} />
          {stops.map((s, i) => (
            <PinMarker
              key={s.id}
              position={s}
              label={s.role === "start" ? "A" : s.role === "end" ? "B" : String(i)}
              title={
                s.role === "start"
                  ? "Start"
                  : s.role === "end"
                    ? "Destination"
                    : `Stop ${i}`
              }
              color={
                s.role === "start"
                  ? "#0F5C4C"
                  : s.role === "end"
                    ? "#C45C26"
                    : "#3B6B9A"
              }
              scale={s.role === "via" ? 9 : 12}
              fontSize={10}
            />
          ))}
          <FitBounds points={path} padding={48} />
        </>
      ) : null}
    </MaplibreCanvas>
  );
}
