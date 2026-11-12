"use client";

import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { useEffect } from "react";

import type { MatchResult } from "./types";

const SRC = "cc-corridor-hint";
const LAYER = "cc-corridor-hint-line";

/** Visual walk-to-route segments for selected match (pickup + dropoff). */
export function useCorridorHints({
  map,
  match,
  passengerPickup,
  passengerDest,
}: {
  map: MapLibreMap | null;
  match: MatchResult | null;
  passengerPickup: { lat: number; lng: number } | null;
  passengerDest: { lat: number; lng: number } | null;
}) {
  useEffect(() => {
    if (!map) return;

    const ensure = () => {
      if (!map.getSource(SRC)) {
        map.addSource(SRC, {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
      }
      if (!map.getLayer(LAYER)) {
        map.addLayer({
          id: LAYER,
          type: "line",
          source: SRC,
          paint: {
            "line-color": "#30E07A",
            "line-width": 3,
            "line-opacity": 0.75,
            "line-dasharray": [1.2, 1.6],
          },
        });
      }
    };

    if (map.isStyleLoaded()) ensure();
    else map.once("load", ensure);
  }, [map]);

  useEffect(() => {
    if (!map) return;
    const src = map.getSource(SRC) as GeoJSONSource | undefined;
    if (!src) return;

    if (!match || !passengerPickup || !passengerDest) {
      src.setData({ type: "FeatureCollection", features: [] });
      return;
    }

    const features = [
      {
        type: "Feature" as const,
        properties: { kind: "pickup" },
        geometry: {
          type: "LineString" as const,
          coordinates: [
            [passengerPickup.lng, passengerPickup.lat],
            [match.pickup.suggested.lng, match.pickup.suggested.lat],
          ],
        },
      },
      {
        type: "Feature" as const,
        properties: { kind: "dropoff" },
        geometry: {
          type: "LineString" as const,
          coordinates: [
            [match.destination.suggested.lng, match.destination.suggested.lat],
            [passengerDest.lng, passengerDest.lat],
          ],
        },
      },
    ];

    src.setData({ type: "FeatureCollection", features });
  }, [map, match, passengerPickup, passengerDest]);
}
