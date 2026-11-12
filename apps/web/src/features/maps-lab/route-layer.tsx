"use client";

import {
  LngLatBounds,
  type GeoJSONSource,
  type Map as MapLibreMap,
} from "maplibre-gl";
import { useEffect, useRef } from "react";

const SOURCE = "cc-route";
const CASE = "cc-route-case";
const GLOW = "cc-route-glow";
const LINE = "cc-route-line";

/** Google Maps–style route blue */
const ROUTE_BLUE = "#1A73E8";
const ROUTE_CASE = "#FFFFFF";

type RouteLayerProps = {
  map: MapLibreMap | null;
  coordinates: [number, number][];
};

export function useRouteLayer({ map, coordinates }: RouteLayerProps) {
  const animRef = useRef<number | null>(null);

  useEffect(() => {
    if (!map) return;

    const ensure = () => {
      if (!map.getSource(SOURCE)) {
        map.addSource(SOURCE, {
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
          source: SOURCE,
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": ROUTE_BLUE,
            "line-width": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10,
              10,
              16,
              22,
            ],
            "line-opacity": 0.22,
            "line-blur": 2,
          },
        });
      }
      if (!map.getLayer(CASE)) {
        map.addLayer({
          id: CASE,
          type: "line",
          source: SOURCE,
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": ROUTE_CASE,
            "line-width": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10,
              8,
              16,
              14,
            ],
            "line-opacity": 0.95,
          },
        });
      }
      if (!map.getLayer(LINE)) {
        map.addLayer({
          id: LINE,
          type: "line",
          source: SOURCE,
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": ROUTE_BLUE,
            "line-width": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10,
              5,
              16,
              9,
            ],
            "line-opacity": 1,
          },
        });
      }
    };

    if (map.isStyleLoaded()) ensure();
    else map.once("load", ensure);

    // Re-add after setStyle (basemap switch)
    const onStyle = () => {
      window.setTimeout(ensure, 60);
    };
    map.on("style.load", onStyle);

    return () => {
      map.off("style.load", onStyle);
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [map]);

  useEffect(() => {
    if (!map) return;
    if (animRef.current) cancelAnimationFrame(animRef.current);

    const apply = () => {
      const src = map.getSource(SOURCE) as GeoJSONSource | undefined;
      if (!src) return false;

      if (coordinates.length < 2) {
        src.setData({
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: [] },
        });
        return true;
      }

      const total = coordinates.length;
      const duration = Math.min(1200, 350 + total * 3);
      const start = performance.now();

      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const ease = 1 - Math.pow(1 - t, 3);
        const count = Math.max(2, Math.floor(ease * total));
        src.setData({
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: coordinates.slice(0, count),
          },
        });
        if (t < 1) animRef.current = requestAnimationFrame(tick);
      };

      animRef.current = requestAnimationFrame(tick);

      const bounds = coordinates.reduce(
        (b, c) => b.extend(c),
        new LngLatBounds(coordinates[0], coordinates[0]),
      );
      // Flat top-down like Google Maps — never tilt
      map.fitBounds(bounds, {
        padding: { top: 88, bottom: 120, left: 380, right: 72 },
        duration: 900,
        pitch: 0,
        bearing: 0,
        maxZoom: 15.5,
        essential: true,
      });
      return true;
    };

    if (!apply()) {
      const retry = window.setTimeout(() => {
        apply();
      }, 120);
      return () => {
        window.clearTimeout(retry);
        if (animRef.current) cancelAnimationFrame(animRef.current);
      };
    }

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [map, coordinates]);
}
