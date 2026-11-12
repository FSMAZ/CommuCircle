"use client";

import { useMap } from "@vis.gl/react-google-maps";
import { useEffect } from "react";

import { getMaps } from "@/features/map/google/google-maps";
import type { MapZone } from "@/features/map/hex-cell";

/** Hex outlines on the Google renderer. Same cells as the MapLibre layer. */
export function GoogleZoneLayer({ zones }: { zones: readonly MapZone[] }) {
  const map = useMap();

  useEffect(() => {
    const maps = getMaps();
    if (!map || !maps) return;
    const shapes = zones
      .filter((zone) => zone.ring.length >= 4)
      .map(
        (zone) =>
          new maps.Polygon({
            map,
            paths: zone.ring,
            strokeColor: "#009e46",
            strokeOpacity: 0.9,
            strokeWeight: 1.5,
            fillColor: "#70b94b",
            fillOpacity: 0.28,
            clickable: false,
          }),
      );
    return () => {
      shapes.forEach((shape) => shape.setMap(null));
    };
  }, [map, zones]);

  return null;
}
