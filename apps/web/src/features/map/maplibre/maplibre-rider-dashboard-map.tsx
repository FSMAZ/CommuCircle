"use client";

import { useMemo, type ComponentProps } from "react";

import type { GoogleRiderDashboardMap } from "@/features/map/google/google-rider-dashboard-map";
import { MaplibreCanvas } from "@/features/map/maplibre/maplibre-canvas";
import { MaplibreControls } from "@/features/map/maplibre/maplibre-controls";
import {
  FitBounds,
  LineLayer,
  PinMarker,
} from "@/features/map/maplibre/maplibre-layers";
import { storedJourney } from "@/features/discovery/route-segment";
import { decodePolyline } from "@/features/map/polyline";
import { DEFAULT_MAP_CENTER, type LatLng } from "@/features/map/types";

type RiderDashboardMapProps = ComponentProps<typeof GoogleRiderDashboardMap>;

/** MapLibre rider dashboard map. Same contract as `GoogleRiderDashboardMap`. */
export function MaplibreRiderDashboardMap({ ride }: RiderDashboardMapProps) {
  const center = useMemo(() => {
    if (ride) return { lat: ride.pickup.lat, lng: ride.pickup.lng };
    return DEFAULT_MAP_CENTER;
  }, [ride]);

  const walkPath = useMemo<LatLng[] | null>(
    () =>
      ride
        ? [
            { lat: ride.home.lat, lng: ride.home.lng },
            { lat: ride.pickup.lat, lng: ride.pickup.lng },
          ]
        : null,
    [ride],
  );

  const journey = useMemo(() => {
    if (!ride) return null;
    let path: LatLng[] | null = null;
    if (ride.route.encodedPolyline) {
      try {
        path = decodePolyline(ride.route.encodedPolyline);
      } catch {
        path = null;
      }
    }
    return storedJourney({
      path,
      geometrySource: ride.route.geometrySource,
      board: ride.pickup,
      boardIsRouteStart: false,
      alight: ride.destination,
      alightIsRouteEnd: false,
    });
  }, [ride]);

  const fitPoints = useMemo(() => {
    if (!ride) return [];
    const pts: LatLng[] = [ride.home, ride.pickup, ride.destination].map((p) => ({
      lat: p.lat,
      lng: p.lng,
    }));
    if (journey?.fullPath) pts.push(...journey.fullPath);
    return pts;
  }, [ride, journey]);

  return (
    <MaplibreCanvas
      className="h-full w-full"
      defaultCenter={center}
      defaultGoogleZoom={13}
    >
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
      {ride ? (
        <>
          <PinMarker
            position={ride.home}
            label="Y"
            title="You"
            color="#1D4ED8"
            scale={11}
            fontSize={10}
          />
          <PinMarker
            position={ride.pickup}
            label="P"
            title="Pickup"
            color="#C45C26"
            scale={13}
            fontSize={10}
          />
          <PinMarker
            position={ride.destination}
            label="W"
            title="Destination"
            color="#0F5C4C"
            scale={12}
            fontSize={10}
          />
        </>
      ) : null}
      <FitBounds points={fitPoints} padding={72} />
      <MaplibreControls className="absolute bottom-44 right-3 z-20" />
    </MaplibreCanvas>
  );
}
