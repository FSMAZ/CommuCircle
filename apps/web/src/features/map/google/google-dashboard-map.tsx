"use client";

import { Map, useMap } from "@vis.gl/react-google-maps";
import { useEffect, useMemo } from "react";

import type {
  DashboardRequest,
  DashboardRoute,
} from "@/features/driver-dashboard/types";
import { getMaps } from "@/features/map/google/google-maps";
import { MapControls } from "@/features/map/google/map-controls";
import { decodePolyline } from "@/features/map/polyline";

type DashboardMapProps = {
  route: DashboardRoute | null;
  accepted: DashboardRequest[];
};

export function GoogleDashboardMap({ route, accepted }: DashboardMapProps) {
  const center = useMemo(() => {
    if (route) return { lat: route.home.lat, lng: route.home.lng };
    return { lat: 24.8607, lng: 67.0011 };
  }, [route]);

  return (
    <Map
      className="h-full w-full"
      defaultCenter={center}
      defaultZoom={12}
      gestureHandling="greedy"
      disableDefaultUI
      clickableIcons={false}
    >
      <TrafficLayer />
      <RouteLayer route={route} accepted={accepted} />
      <MapControls className="absolute bottom-3 right-3 z-20" />
    </Map>
  );
}

function TrafficLayer() {
  const map = useMap();
  useEffect(() => {
    const maps = getMaps();
    if (!map || !maps) return;
    const layer = new maps.TrafficLayer();
    layer.setMap(map);
    return () => layer.setMap(null);
  }, [map]);
  return null;
}

function RouteLayer({
  route,
  accepted,
}: {
  route: DashboardRoute | null;
  accepted: DashboardRequest[];
}) {
  const map = useMap();

  useEffect(() => {
    const maps = getMaps();
    if (!map || !maps || !route) return;

    const markers: google.maps.Marker[] = [];
    const listeners: google.maps.MapsEventListener[] = [];
    let poly: google.maps.Polyline | null = null;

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

    pin(route.home, "H", "#0F5C4C", 13);
    route.stops.forEach((s, i) => {
      pin(
        s,
        s.kind === "pickup" ? String(i + 1) : "D",
        s.kind === "pickup" ? "#C45C26" : "#3B6B9A",
      );
    });
    pin(route.destination, "W", "#0F5C4C", 13);

    accepted.forEach((r) => {
      pin(r.stop, "R", "#1D4ED8", 10);
    });

    if (route.encodedPolyline) {
      try {
        poly = new maps.Polyline({
          map,
          path: decodePolyline(route.encodedPolyline),
          strokeColor: "#0F5C4C",
          strokeOpacity: 0.85,
          strokeWeight: 5,
        });
      } catch {
        poly = null;
      }
    }

    // Straight path fallback: no Directions API (billing).
    if (!poly) {
      poly = new maps.Polyline({
        map,
        path: [
          { lat: route.home.lat, lng: route.home.lng },
          ...route.stops.map((s) => ({ lat: s.lat, lng: s.lng })),
          { lat: route.destination.lat, lng: route.destination.lng },
        ],
        strokeColor: "#0F5C4C",
        strokeOpacity: 0.85,
        strokeWeight: 5,
      });
    }

    const bounds = new maps.LatLngBounds();
    bounds.extend(route.home);
    bounds.extend(route.destination);
    route.stops.forEach((s) => bounds.extend(s));
    accepted.forEach((r) => bounds.extend(r.stop));
    map.fitBounds(bounds, 64);

    return () => {
      listeners.forEach((l) => l.remove());
      markers.forEach((m) => m.setMap(null));
      poly?.setMap(null);
    };
  }, [map, route, accepted]);

  return null;
}
