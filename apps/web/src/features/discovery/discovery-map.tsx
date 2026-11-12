"use client";

import L from "leaflet";
import {
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  TileLayer,
  useMap,
} from "react-leaflet";
import { useEffect, useMemo } from "react";

import type { DiscoveryMatch, DiscoveryPlace } from "@/features/discovery/types";
import { zonesForPoints } from "@/features/map/hex-cell";
import { cityMapFrame, nearestCity } from "@/features/onboarding/pakistan-geo";
import { decodePolylineToLatLng } from "@/features/routes/polyline";
import { MapInvalidateSize } from "@/features/routes/map/leaflet-map-utils";
import {
  LEAFLET_MAP_TILES,
  LEAFLET_MAP_LABELS_TILES,
  LEAFLET_MAP_MAX_NATIVE_ZOOM,
  LEAFLET_MAP_OPTIONS,
  LEAFLET_MAX_ZOOM,
  leafletPinIcon,
  roadRouteStyle,
} from "@/features/routes/map/leaflet-map-shared";

import "leaflet/dist/leaflet.css";
import "@/features/routes/map/route-map.css";

type DiscoveryMapProps = {
  home: DiscoveryPlace | null;
  destination: DiscoveryPlace | null;
  matches: DiscoveryMatch[];
  selectedId: string | null;
  onSelectMatch: (id: string) => void;
};

function FitBounds({ points }: { points: Array<[number, number]> }) {
  const map = useMap();
  useEffect(() => {
    if (points.length < 1) return;
    map.fitBounds(L.latLngBounds(points), { padding: [28, 28], maxZoom: 12 });
  }, [map, points]);
  return null;
}

export function DiscoveryMap({
  home,
  destination,
  matches,
  selectedId,
  onSelectMatch,
}: DiscoveryMapProps) {
  const selected = matches.find((m) => m.id === selectedId) ?? null;

  const frame = useMemo(() => {
    const pin = home ?? destination;
    const cityId = pin ? nearestCity(pin.lat, pin.lng)?.id : null;
    return cityMapFrame(cityId);
  }, [home, destination]);

  const center = frame.center;
  const cityFit = useMemo(
    () => [frame.bounds[0], frame.bounds[1]] as Array<[number, number]>,
    [frame],
  );

  const drivePath = useMemo(() => {
    if (!selected) return [] as Array<[number, number]>;
    const encoded = selected.routePreview.encodedPolyline;
    if (encoded) {
      const decoded = decodePolylineToLatLng(encoded);
      if (decoded.length >= 2) return decoded;
    }
    const dest = destination ?? {
      lat: selected.routePreview.destLat ?? selected.stopLat,
      lng: selected.routePreview.destLng ?? selected.stopLng,
    };
    return [
      [selected.stopLat, selected.stopLng],
      [dest.lat, dest.lng],
    ] as Array<[number, number]>;
  }, [selected, destination]);

  const walkPath = useMemo(() => {
    if (!home || !selected) return [] as Array<[number, number]>;
    return [
      [home.lat, home.lng],
      [selected.stopLat, selected.stopLng],
    ] as Array<[number, number]>;
  }, [home, selected]);

  const zones = useMemo(() => {
    const points: Array<{ lat: number; lng: number }> = [];
    if (home) points.push(home);
    if (destination) points.push(destination);
    if (home && destination) {
      const steps = 8;
      for (let i = 1; i < steps; i += 1) {
        const t = i / steps;
        points.push({
          lat: home.lat + (destination.lat - home.lat) * t,
          lng: home.lng + (destination.lng - home.lng) * t,
        });
      }
    }
    for (const pair of drivePath) points.push({ lat: pair[0], lng: pair[1] });
    return zonesForPoints(points);
  }, [home, destination, drivePath]);

  const styles = roadRouteStyle();

  return (
    <MapContainer
      center={center}
      zoom={11}
      scrollWheelZoom
      className="cc-route-map h-full min-h-[180px] w-full"
      {...LEAFLET_MAP_OPTIONS}
      minZoom={9}
    >
      <TileLayer
        url={LEAFLET_MAP_TILES}
        maxZoom={LEAFLET_MAX_ZOOM}
        maxNativeZoom={LEAFLET_MAP_MAX_NATIVE_ZOOM}
        className="cc-tiles"
      />
      <TileLayer
        url={LEAFLET_MAP_LABELS_TILES}
        maxZoom={LEAFLET_MAX_ZOOM}
        maxNativeZoom={LEAFLET_MAP_MAX_NATIVE_ZOOM}
        className="cc-tiles cc-tiles--labels"
      />
      <MapInvalidateSize />
      <FitBounds points={cityFit} />
      {zones.map((zone) => (
        <Polygon
          key={zone.id}
          positions={zone.ring.map((point) => [point.lat, point.lng])}
          pathOptions={{
            color: "#009e46",
            weight: 1.5,
            opacity: 0.9,
            fillColor: "#70b94b",
            fillOpacity: 0.28,
          }}
        />
      ))}
      {walkPath.length > 1 ? (
        <Polyline
          positions={walkPath}
          pathOptions={{
            color: "#1D4ED8",
            weight: 4,
            opacity: 0.85,
            dashArray: "8, 10",
            lineJoin: "round",
            lineCap: "round",
          }}
        />
      ) : null}
      {drivePath.length > 1 ? (
        <>
          <Polyline positions={drivePath} pathOptions={styles.casing} />
          <Polyline positions={drivePath} pathOptions={styles.line} />
        </>
      ) : null}
      {home ? (
        <Marker position={[home.lat, home.lng]} icon={leafletPinIcon("#1D4ED8", "You", 28)} />
      ) : null}
      {destination ? (
        <Marker
          position={[destination.lat, destination.lng]}
          icon={leafletPinIcon("#0F5C4C", "To", 28)}
        />
      ) : null}
      {matches.map((m, i) => {
        const active = m.id === selectedId;
        return (
          <Marker
            key={m.id}
            position={[m.stopLat, m.stopLng]}
            icon={leafletPinIcon(active ? "#C45C26" : "#0F5C4C", String(i + 1), active ? 34 : 30)}
            eventHandlers={{ click: () => onSelectMatch(m.id) }}
          />
        );
      })}
    </MapContainer>
  );
}
