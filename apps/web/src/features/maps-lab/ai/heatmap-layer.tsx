"use client";

import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { useEffect } from "react";

import type { HeatCell } from "./types";

const SRC = "cc-ai-heatmap";
const LAYER = "cc-ai-heatmap-circles";

export function useDemandHeatmap({
  map,
  cells,
  visible,
}: {
  map: MapLibreMap | null;
  cells: HeatCell[];
  visible: boolean;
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
          type: "circle",
          source: SRC,
          paint: {
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["get", "intensity"],
              0,
              18,
              1,
              52,
            ],
            "circle-color": [
              "interpolate",
              ["linear"],
              ["get", "intensity"],
              0,
              "#1a3a4a",
              0.45,
              "#00D2F2",
              0.75,
              "#30E07A",
              1,
              "#f5c542",
            ],
            "circle-opacity": 0.28,
            "circle-blur": 0.85,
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
    if (!visible || !cells.length) {
      src.setData({ type: "FeatureCollection", features: [] });
      return;
    }
    src.setData({
      type: "FeatureCollection",
      features: cells.map((c) => ({
        type: "Feature",
        properties: { intensity: c.intensity, label: c.label, weight: c.weight },
        geometry: { type: "Point", coordinates: [c.lng, c.lat] },
      })),
    });
  }, [map, cells, visible]);
}
