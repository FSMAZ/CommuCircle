"use client";

import { Map, useMap } from "@vis.gl/react-google-maps";
import { useEffect, useMemo } from "react";

import type { RiderTodayRide } from "@/features/rider-dashboard/types";
import { getMaps } from "@/features/routes/map/google-maps";
import { MapControls } from "@/features/routes/map/map-controls";

type RiderDashboardMapProps = {
  ride: RiderTodayRide | null;
};

/** Markers + polyline only: no Directions API (billing not required). */
export function RiderDashboardMap({ ride }: RiderDashboardMapProps) {
  const center = useMemo(() => {
    if (ride) return { lat: ride.pickup.lat, lng: ride.pickup.lng };
    return { lat: 24.8607, lng: 67.0011 };
  }, [ride]);

  return (
    <Map
      className="h-full w-full"
      defaultCenter={center}
      defaultZoom={13}
      gestureHandling="greedy"
      disableDefaultUI
      clickableIcons={false}
    >
      <RideLayer ride={ride} />
      <MapControls className="absolute bottom-44 right-3 z-20" />
    </Map>
  );
}

function RideLayer({ ride }: { ride: RiderTodayRide | null }) {
  const map = useMap();

  useEffect(() => {
    const maps = getMaps();
    if (!map || !maps || !ride) return;

    const markers: google.maps.Marker[] = [];
    const polys: google.maps.Polyline[] = [];

    function pin(
      pos: { lat: number; lng: number },
      label: string,
      color: string,
      scale = 12,
    ) {
      markers.push(
        new maps!.Marker({
          map,
          position: pos,
          label: {
            text: label,
            color: "#fff",
            fontWeight: "700",
            fontSize: "10px",
          },
          icon: {
            path: maps!.SymbolPath.CIRCLE,
            scale,
            fillColor: color,
            fillOpacity: 1,
            strokeColor: "#fff",
            strokeWeight: 2,
          },
        }),
      );
    }

    pin(ride.home, "Y", "#1D4ED8", 11);
    pin(ride.pickup, "P", "#C45C26", 13);
    pin(ride.destination, "W", "#0F5C4C", 12);

    const bounds = new maps.LatLngBounds();
    bounds.extend(ride.home);
    bounds.extend(ride.pickup);
    bounds.extend(ride.destination);
    map.fitBounds(bounds, 72);

    // Walk hint (dashed)
    polys.push(
      new maps.Polyline({
        map,
        path: [ride.home, ride.pickup],
        strokeOpacity: 0,
        icons: [
          {
            icon: {
              path: "M 0,-1 0,1",
              strokeOpacity: 1,
              scale: 3,
              strokeColor: "#1D4ED8",
            },
            offset: "0",
            repeat: "11px",
          },
        ],
      }),
    );

    if (ride.route.encodedPolyline && maps.geometry?.encoding) {
      try {
        polys.push(
          new maps.Polyline({
            map,
            path: maps.geometry.encoding.decodePath(ride.route.encodedPolyline),
            strokeColor: "#0F5C4C",
            strokeOpacity: 0.75,
            strokeWeight: 5,
          }),
        );
      } catch {
        polys.push(
          new maps.Polyline({
            map,
            path: [ride.pickup, ride.destination],
            strokeColor: "#0F5C4C",
            strokeOpacity: 0.75,
            strokeWeight: 5,
          }),
        );
      }
    } else {
      polys.push(
        new maps.Polyline({
          map,
          path: [ride.pickup, ride.destination],
          strokeColor: "#0F5C4C",
          strokeOpacity: 0.75,
          strokeWeight: 5,
        }),
      );
    }

    return () => {
      markers.forEach((m) => m.setMap(null));
      polys.forEach((p) => p.setMap(null));
    };
  }, [map, ride]);

  return null;
}
