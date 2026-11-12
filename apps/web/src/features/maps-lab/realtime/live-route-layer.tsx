"use client";

import { LngLatBounds, type GeoJSONSource, type Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useRef } from "react";

const SRC = "cc-live-route";
const GLOW = "cc-live-route-glow";
const LINE = "cc-live-route-line";

/** Secondary route polyline for matched / active live rides. */
export function useLiveRouteLayer({
  map,
  coordinates,
  fit,
  fitKey,
}: {
  map: MapLibreMap | null;
  coordinates: [number, number][];
  fit?: boolean;
  fitKey?: string | null;
}) {
  const fittedKey = useRef<string | null>(null);

  useEffect(() => {
    if (!map) return;
    const ensure = () => {
      if (!map.getSource(SRC)) {
        map.addSource(SRC, {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates: [] },
          },
        });
      }
      if (!map.getLayer(GLOW)) {
        map.addLayer({
          id: GLOW,
          type: "line",
          source: SRC,
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": "#30E07A",
            "line-width": 14,
            "line-opacity": 0.22,
            "line-blur": 2,
          },
        });
      }
      if (!map.getLayer(LINE)) {
        map.addLayer({
          id: LINE,
          type: "line",
          source: SRC,
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": "#30E07A",
            "line-width": 4.5,
            "line-opacity": 0.95,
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
    if (coordinates.length < 2) {
      src.setData({
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates: [] },
      });
      return;
    }
    src.setData({
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates },
    });
    const key = fitKey ?? `${coordinates.length}:${coordinates[0]?.join(",")}`;
    if (fit && fittedKey.current !== key) {
      fittedKey.current = key;
      const bounds = coordinates.reduce(
        (b, c) => b.extend(c),
        new LngLatBounds(coordinates[0], coordinates[0]),
      );
      map.fitBounds(bounds, {
        padding: { top: 120, bottom: 300, left: 48, right: 48 },
        duration: 800,
        maxZoom: 14,
      });
    }
  }, [map, coordinates, fit, fitKey]);
}
