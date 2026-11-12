"use client";

import { useMemo, type ComponentProps } from "react";

import { matchJourney } from "@/features/discovery/match-journey";
import { zonesForPoints } from "@/features/map/hex-cell";
import type { GoogleDiscoveryMap } from "@/features/map/google/google-discovery-map";
import { MaplibreCanvas } from "@/features/map/maplibre/maplibre-canvas";
import { MaplibreControls } from "@/features/map/maplibre/maplibre-controls";
import {
  FitBounds,
  LineLayer,
  PinMarker,
  ZoneLayer,
} from "@/features/map/maplibre/maplibre-layers";
import { DEFAULT_MAP_CENTER, type LatLng } from "@/features/map/types";

type DiscoveryMapProps = ComponentProps<typeof GoogleDiscoveryMap>;

/**
 * MapLibre discovery map. The captain's saved line stays faded. The portion
 * between boarding and leaving is drawn on top when that line exists.
 * Selecting a route only changes which line is focused.
 */
export function MaplibreDiscoveryMap({
  home,
  destination,
  matches,
  selectedId,
  onSelectMatch,
}: DiscoveryMapProps) {
  const center = useMemo(() => {
    if (home) return { lat: home.lat, lng: home.lng };
    if (destination) return { lat: destination.lat, lng: destination.lng };
    return DEFAULT_MAP_CENTER;
  }, [home, destination]);

  const selected = matches.find((m) => m.id === selectedId) ?? null;
  const journey = useMemo(
    () => (selected ? matchJourney(selected) : null),
    [selected],
  );

  const walkPath = useMemo<LatLng[] | null>(() => {
    if (!home || !selected) return null;
    return [
      { lat: home.lat, lng: home.lng },
      { lat: selected.stopLat, lng: selected.stopLng },
    ];
  }, [home, selected]);

  const fitPoints = useMemo(() => {
    const pts: LatLng[] = [];
    if (home) pts.push(home);
    if (destination) pts.push(destination);
    if (journey?.fullPath) pts.push(...journey.fullPath);
    else if (selected) {
      pts.push({ lat: selected.stopLat, lng: selected.stopLng });
      for (const stop of selected.stops ?? []) pts.push(stop);
    } else {
      matches.forEach((m) => pts.push({ lat: m.stopLat, lng: m.stopLng }));
    }
    return pts;
  }, [home, destination, journey, selected, matches]);

  const zones = useMemo(() => {
    const points: LatLng[] = [];
    if (home) points.push(home);
    if (destination) points.push(destination);
    const line = journey?.fullPath ?? selected?.stops ?? [];
    points.push(...line);
    return zonesForPoints(points);
  }, [home, destination, journey, selected]);

  const preview = selected?.routePreview;

  return (
    <MaplibreCanvas
      className="h-full w-full"
      defaultCenter={center}
      defaultGoogleZoom={13}
    >
      <ZoneLayer zones={zones} />
      {journey?.fullPath ? (
        <LineLayer
          path={journey.fullPath}
          color="#0F5C4C"
          width={4}
          opacity={0.28}
          dashed={!journey.road}
        />
      ) : null}
      {journey?.segmentPath ? (
        <LineLayer
          path={journey.segmentPath}
          color="#C45C26"
          width={6}
          opacity={0.95}
          dashed={!journey.road}
        />
      ) : null}
      {walkPath ? (
        <LineLayer path={walkPath} color="#1D4ED8" width={3} opacity={1} dashed />
      ) : null}

      {home ? (
        <PinMarker
          position={home}
          label="You"
          title="Your start"
          color="#1D4ED8"
          scale={11}
          fontSize={10}
        />
      ) : null}
      {destination ? (
        <PinMarker
          position={destination}
          label="To"
          title="Your destination"
          color="#0F5C4C"
          scale={11}
          fontSize={10}
        />
      ) : null}

      {preview?.homeLat != null && preview.homeLng != null ? (
        <PinMarker
          position={{ lat: preview.homeLat, lng: preview.homeLng }}
          label="S"
          title="Trip start area"
          color="#6B7280"
          scale={9}
          fontSize={9}
        />
      ) : null}
      {preview?.destLat != null && preview.destLng != null ? (
        <PinMarker
          position={{ lat: preview.destLat, lng: preview.destLng }}
          label="E"
          title="Trip end area"
          color="#6B7280"
          scale={9}
          fontSize={9}
        />
      ) : null}

      {(selected?.stops ?? []).map((stop) => (
        <PinMarker
          key={stop.id}
          position={stop}
          label={stop.kind === "dropoff" ? "D" : "P"}
          title={stop.address}
          color="#0F5C4C"
          scale={8}
          fontSize={9}
        />
      ))}

      {matches.map((m, i) => {
        const isSelected = m.id === selectedId;
        return (
          <PinMarker
            key={m.id}
            position={{ lat: m.stopLat, lng: m.stopLng }}
            label={String(i + 1)}
            title={`Match ${i + 1}${isSelected ? " (selected)" : ""}`}
            color={isSelected ? "#C45C26" : "#0F5C4C"}
            scale={isSelected ? 15 : 12}
            fontSize={10}
            zIndex={10}
            onClick={() => onSelectMatch(m.id)}
          />
        );
      })}

      <FitBounds points={fitPoints} padding={64} />
      <MaplibreControls className="absolute bottom-3 right-3 z-20" />
    </MaplibreCanvas>
  );
}
