"use client";

import { Map, useMap } from "@vis.gl/react-google-maps";
import { useEffect } from "react";

import type { RouteStop } from "@/features/onboarding/corridor-engine";
import { getMaps } from "@/features/map/google/google-maps";

type GoogleCorridorMapProps = {
  stops: RouteStop[];
};

/** Map preview: markers + straight polylines only (no Directions/Billing API). */
export function GoogleCorridorMap({ stops }: GoogleCorridorMapProps) {
  return (
    <Map
      className="h-full w-full"
      defaultCenter={{ lat: stops[0]!.lat, lng: stops[0]!.lng }}
      defaultZoom={11}
      gestureHandling="greedy"
      disableDefaultUI
      clickableIcons={false}
    >
      <PolylineLayer stops={stops} />
    </Map>
  );
}

function PolylineLayer({ stops }: { stops: RouteStop[] }) {
  const map = useMap();

  useEffect(() => {
    const maps = getMaps();
    if (!map || !maps || stops.length < 2) return;

    const markers: google.maps.Marker[] = [];
    const bounds = new maps.LatLngBounds();

    stops.forEach((s, i) => {
      bounds.extend({ lat: s.lat, lng: s.lng });
      const color =
        s.role === "start" ? "#0F5C4C" : s.role === "end" ? "#C45C26" : "#3B6B9A";
      markers.push(
        new maps.Marker({
          map,
          position: { lat: s.lat, lng: s.lng },
          label: {
            text: s.role === "start" ? "A" : s.role === "end" ? "B" : String(i),
            color: "#fff",
            fontWeight: "700",
            fontSize: "10px",
          },
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: s.role === "via" ? 9 : 12,
            fillColor: color,
            fillOpacity: 1,
            strokeColor: "#fff",
            strokeWeight: 2,
          },
        }),
      );
    });

    const poly = new maps.Polyline({
      map,
      path: stops.map((s) => ({ lat: s.lat, lng: s.lng })),
      strokeColor: "#0F5C4C",
      strokeOpacity: 0.85,
      strokeWeight: 5,
    });

    map.fitBounds(bounds, 48);

    return () => {
      markers.forEach((m) => m.setMap(null));
      poly.setMap(null);
    };
  }, [map, stops]);

  return null;
}
