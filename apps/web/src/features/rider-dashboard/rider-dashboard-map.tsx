"use client";

import L from "leaflet";
import {
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  useMap,
} from "react-leaflet";
import { useEffect, useMemo } from "react";

import type { RiderTodayRide } from "@/features/rider-dashboard/types";
import { decodePolylineToLatLng } from "@/features/routes/polyline";
import { MapInvalidateSize } from "@/features/routes/map/leaflet-map-utils";
import {
  DEFAULT_MAP_CENTER,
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

type RiderDashboardMapProps = {
  ride: RiderTodayRide | null;
};

function FitRideBounds({ points }: { points: Array<[number, number]> }) {
  const map = useMap();
  useEffect(() => {
    if (points.length < 2) return;
    map.fitBounds(L.latLngBounds(points), { padding: [52, 52], maxZoom: 15 });
  }, [map, points]);
  return null;
}

export function RiderDashboardMap({ ride }: RiderDashboardMapProps) {
  const center = useMemo((): [number, number] => {
    if (ride) return [ride.pickup.lat, ride.pickup.lng];
    return DEFAULT_MAP_CENTER;
  }, [ride]);

  const fitPoints = useMemo((): Array<[number, number]> => {
    if (!ride) return [];
    return [
      [ride.home.lat, ride.home.lng],
      [ride.pickup.lat, ride.pickup.lng],
      [ride.destination.lat, ride.destination.lng],
    ];
  }, [ride]);

  const drivePath = useMemo((): Array<[number, number]> => {
    if (!ride) return [];
    if (ride.route.encodedPolyline) {
      const decoded = decodePolylineToLatLng(ride.route.encodedPolyline);
      if (decoded.length >= 2) return decoded;
    }
    return [
      [ride.pickup.lat, ride.pickup.lng],
      [ride.destination.lat, ride.destination.lng],
    ];
  }, [ride]);

  const walkPath = useMemo((): Array<[number, number]> => {
    if (!ride) return [];
    return [
      [ride.home.lat, ride.home.lng],
      [ride.pickup.lat, ride.pickup.lng],
    ];
  }, [ride]);

  const styles = roadRouteStyle();

  if (!ride) {
    return (
      <div className="flex h-full min-h-[200px] items-center justify-center bg-[#e8eef4] text-[14px] text-[var(--color-fg-muted)]">
        No active ride on map
      </div>
    );
  }

  return (
    <MapContainer
      center={center}
      zoom={13}
      scrollWheelZoom
      className="cc-route-map h-full min-h-[200px] w-full"
      {...LEAFLET_MAP_OPTIONS}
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
      <FitRideBounds points={fitPoints} />
      {walkPath.length > 1 ? (
        <Polyline
          positions={walkPath}
          pathOptions={{
            color: "#1D4ED8",
            weight: 4,
            opacity: 0.85,
            dashArray: "8, 10",
          }}
        />
      ) : null}
      {drivePath.length > 1 ? (
        <>
          <Polyline positions={drivePath} pathOptions={styles.casing} />
          <Polyline positions={drivePath} pathOptions={styles.line} />
        </>
      ) : null}
      <Marker position={[ride.home.lat, ride.home.lng]} icon={leafletPinIcon("#1D4ED8", "Y", 28)} />
      <Marker position={[ride.pickup.lat, ride.pickup.lng]} icon={leafletPinIcon("#C45C26", "P", 32)} />
      <Marker position={[ride.destination.lat, ride.destination.lng]} icon={leafletPinIcon("#0F5C4C", "W", 28)} />
    </MapContainer>
  );
}
