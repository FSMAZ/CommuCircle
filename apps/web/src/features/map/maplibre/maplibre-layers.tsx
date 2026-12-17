"use client";

import type { GeoJSONSource, Map as MaplibreMap, Marker } from "maplibre-gl";
import { useEffect, useId, useMemo, useRef } from "react";

import { labelAnchor } from "@/features/map/maplibre/maplibre-basemap";
import { useMaplibre } from "@/features/map/maplibre/maplibre-canvas";
import type { LatLng } from "@/features/map/types";

/** GeoJSON accepted by `GeoJSONSource.setData` (avoids a direct @types/geojson dep). */
type GeoJSONData = Exclude<Parameters<GeoJSONSource["setData"]>[0], string>;

/** Stable, style-safe id for sources/layers. */
function useLayerId(prefix: string) {
  const reactId = useId();
  return `${prefix}-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

/** Remove layers/source without throwing if the map is already gone. */
function safeRemove(map: MaplibreMap, layerIds: string[], sourceId: string) {
  try {
    for (const id of layerIds) if (map.getLayer(id)) map.removeLayer(id);
    if (map.getSource(sourceId)) map.removeSource(sourceId);
  } catch {
    // Map was removed (unmount order); nothing to clean.
  }
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

// ── Pin marker ──────────────────────────────────────────────────────────

type PinMarkerProps = {
  position: LatLng;
  label: string;
  color: string;
  /** Radius in px — same meaning as Google `SymbolPath.CIRCLE` `scale`. */
  scale?: number;
  fontSize?: number;
  /** Accessible name; defaults to the label. */
  title?: string;
  zIndex?: number;
  /** Which part of the pin sits on the coordinate. Defaults to the centre. */
  anchor?: "center" | "bottom";
  /** Pixel shift so Start and End stay readable when the pins are close. */
  offset?: [number, number];
  /** Start/End are the journey ends. Car and rider are people in the area. */
  variant?: "point" | "start" | "end" | "car" | "rider";
  draggable?: boolean;
  onDrag?: (point: LatLng) => void;
  onDragEnd?: (point: LatLng) => void;
  onClick?: () => void;
};

function stylePin(
  el: HTMLElement,
  p: Pick<
    PinMarkerProps,
    "label" | "color" | "scale" | "fontSize" | "zIndex" | "variant"
  >,
) {
  if (p.variant === "start" || p.variant === "end") {
    const end = p.variant === "end";
    const color = end ? "#C45C26" : "#0F5C4C";
    const word = end ? "End" : "Start";
    el.replaceChildren();
    el.style.cssText =
      "display:flex;flex-direction:column;align-items:center;background:transparent;border:0;padding:0;box-shadow:none;";
    const pill = document.createElement("div");
    pill.textContent = word;
    pill.style.cssText = `background:${color};color:#fff;font:700 12px/1 system-ui,sans-serif;letter-spacing:.01em;padding:6px 10px;border-radius:10px;border:2px solid #fff;box-shadow:0 2px 8px rgba(15,23,42,.28);`;
    const tip = document.createElement("div");
    tip.style.cssText = `width:0;height:0;margin-top:-1px;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${color};filter:drop-shadow(0 1px 0 #fff);`;
    el.append(pill, tip);
    el.style.zIndex = String(p.zIndex ?? 8);
    return;
  }
  if (p.variant === "car" || p.variant === "rider") {
    const rider = p.variant === "rider";
    const color = rider ? "#1D4ED8" : "#0F5C4C";
    el.replaceChildren();
    el.style.cssText =
      "display:flex;align-items:center;gap:5px;background:#fff;color:#0f172a;border-radius:999px;padding:3px 8px 3px 3px;border:0;box-shadow:0 2px 8px rgba(15,23,42,.28);font:600 11px/1 system-ui,sans-serif;";
    const mark = document.createElement("span");
    mark.textContent = rider ? "R" : "C";
    mark.style.cssText = `display:flex;width:18px;height:18px;align-items:center;justify-content:center;border-radius:999px;background:${color};color:#fff;font:700 10px/1 system-ui,sans-serif;`;
    const name = document.createElement("span");
    name.textContent = p.label;
    el.append(mark, name);
    el.style.zIndex = String(p.zIndex ?? 6);
    return;
  }
  const size = (p.scale ?? 12) * 2;
  el.replaceChildren();
  el.textContent = p.label;
  Object.assign(el.style, {
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: "9999px",
    background: p.color,
    border: "2px solid #fff",
    color: "#fff",
    font: `700 ${p.fontSize ?? 11}px/1 system-ui, sans-serif`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 1px 4px rgba(0,0,0,0.35)",
    padding: "0",
    zIndex: String(p.zIndex ?? 5),
    userSelect: "none",
  } satisfies Partial<CSSStyleDeclaration>);
}

/** Labelled circular pin (DOM marker), optionally draggable or clickable. */
export function PinMarker(props: PinMarkerProps) {
  const ctx = useMaplibre();
  const markerRef = useRef<Marker | null>(null);
  const handlers = useRef(props);
  useEffect(() => {
    handlers.current = props;
  });

  const clickable = Boolean(props.onClick);

  // Create once per map (and when clickability changes the element type).
  useEffect(() => {
    if (!ctx) return;
    const el = document.createElement(clickable ? "button" : "div");
    if (clickable) {
      (el as HTMLButtonElement).type = "button";
      el.style.cursor = "pointer";
      el.addEventListener("click", (event) => {
        event.stopPropagation(); // don't trigger map click (pick mode)
        handlers.current.onClick?.();
      });
    }
    const marker = new ctx.lib.Marker({
      element: el,
      anchor: handlers.current.anchor ?? "center",
      offset: handlers.current.offset ?? [0, 0],
    })
      .setLngLat([handlers.current.position.lng, handlers.current.position.lat])
      .addTo(ctx.map);
    marker.on("drag", () => {
      const { lat, lng } = marker.getLngLat();
      handlers.current.onDrag?.({ lat, lng });
    });
    marker.on("dragend", () => {
      const { lat, lng } = marker.getLngLat();
      handlers.current.onDragEnd?.({ lat, lng });
    });
    markerRef.current = marker;
    return () => {
      marker.remove();
      markerRef.current = null;
    };
  }, [ctx, clickable]);

  const {
    position,
    label,
    color,
    scale,
    fontSize,
    zIndex,
    title,
    draggable,
    variant,
  } = props;

  useEffect(() => {
    markerRef.current?.setLngLat([position.lng, position.lat]);
  }, [position.lat, position.lng, ctx, clickable]);

  const offsetKey = props.offset
    ? `${props.offset[0]},${props.offset[1]}`
    : "0,0";
  useEffect(() => {
    const [x, y] = offsetKey.split(",").map(Number);
    markerRef.current?.setOffset([x ?? 0, y ?? 0]);
  }, [offsetKey, ctx, clickable]);

  useEffect(() => {
    const el = markerRef.current?.getElement();
    if (!el) return;
    stylePin(el, { label, color, scale, fontSize, zIndex, variant });
    el.setAttribute("aria-label", title ?? label);
    el.title = title ?? label;
  }, [label, color, scale, fontSize, zIndex, title, variant, ctx, clickable]);

  useEffect(() => {
    markerRef.current?.setDraggable(Boolean(draggable));
  }, [draggable, ctx, clickable]);

  return null;
}

// ── Line ────────────────────────────────────────────────────────────────

type LineLayerProps = {
  path: LatLng[];
  color: string;
  width?: number;
  opacity?: number;
  /** Short dashes (walking hint), like the Google dashed polylines. */
  dashed?: boolean;
  /** White edge plus a zooming driving line, so the route stays readable on the road. */
  cased?: boolean;
};

const ROAD_CORE_WIDTH = [
  "interpolate",
  ["linear"],
  ["zoom"],
  10,
  4,
  13,
  6,
  16,
  9,
  18,
  12,
] as const;

const ROAD_CASING_WIDTH = [
  "interpolate",
  ["linear"],
  ["zoom"],
  10,
  8,
  13,
  11,
  16,
  15,
  18,
  20,
] as const;

export function LineLayer({
  path,
  color,
  width = 5,
  opacity = 0.9,
  dashed = false,
  cased = false,
}: LineLayerProps) {
  const ctx = useMaplibre();
  const id = useLayerId("cc-line");
  const casingId = `${id}-casing`;

  const data = useMemo<GeoJSONData>(
    () => ({
      type: "Feature",
      properties: {},
      geometry: {
        type: "LineString",
        coordinates: path.map((p) => [p.lng, p.lat]),
      },
    }),
    [path],
  );
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    if (!ctx) return;
    const { map } = ctx;
    map.addSource(id, { type: "geojson", data: dataRef.current });
    if (cased) {
      map.addLayer({
        id: casingId,
        type: "line",
        source: id,
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": "#ffffff",
          "line-width": ROAD_CASING_WIDTH as unknown as number,
          "line-opacity": 0.96,
        },
      });
    }
    map.addLayer({
      id,
      type: "line",
      source: id,
      layout: { "line-join": "round", "line-cap": dashed ? "butt" : "round" },
      paint: cased
        ? {
            "line-color": color,
            "line-width": ROAD_CORE_WIDTH as unknown as number,
            "line-opacity": 1,
          }
        : {
            "line-color": color,
            "line-width": width,
            "line-opacity": opacity,
            ...(dashed ? { "line-dasharray": [2, 1.6] } : {}),
          },
    });
    if (map.getLayer(casingId)) map.moveLayer(casingId);
    if (map.getLayer(id)) map.moveLayer(id);
    return () => safeRemove(map, [id, casingId], id);
  }, [ctx, id, casingId, color, width, opacity, dashed, cased]);

  useEffect(() => {
    if (!ctx) return;
    const source = ctx.map.getSource(id) as GeoJSONSource | undefined;
    void source?.setData(data);
  }, [ctx, id, data]);

  return null;
}

// ── Zone hexes ──────────────────────────────────────────────────────────

type ZoneLayerProps = {
  zones: ReadonlyArray<{ id: string; ring: LatLng[] }>;
};

/** Soft hexes for the journey's cells. Empty rings draw nothing. */
export function ZoneLayer({ zones }: ZoneLayerProps) {
  const ctx = useMaplibre();
  const id = useLayerId("cc-zone");
  const fillId = `${id}-fill`;
  const lineId = `${id}-line`;

  const data = useMemo<GeoJSONData>(
    () => ({
      type: "FeatureCollection",
      features: zones
        .filter((zone) => zone.ring.length >= 4)
        .map((zone) => ({
          type: "Feature" as const,
          properties: { id: zone.id },
          geometry: {
            type: "Polygon" as const,
            coordinates: [zone.ring.map((point) => [point.lng, point.lat])],
          },
        })),
    }),
    [zones],
  );
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    if (!ctx) return;
    const { map } = ctx;
    const beforeLabels = labelAnchor(map);
    map.addSource(id, { type: "geojson", data: dataRef.current });
    map.addLayer(
      {
        id: fillId,
        type: "fill",
        source: id,
        paint: { "fill-color": "#0F5C4C", "fill-opacity": 0.16 },
      },
      beforeLabels,
    );
    map.addLayer(
      {
        id: lineId,
        type: "line",
        source: id,
        paint: {
          "line-color": "#0F5C4C",
          "line-width": 1.25,
          "line-opacity": 0.7,
        },
      },
      beforeLabels,
    );
    return () => safeRemove(map, [fillId, lineId], id);
  }, [ctx, id, fillId, lineId]);

  useEffect(() => {
    if (!ctx) return;
    const source = ctx.map.getSource(id) as GeoJSONSource | undefined;
    void source?.setData(data);
  }, [ctx, id, data]);

  return null;
}

// ── Radius circle ───────────────────────────────────────────────────────

function circlePolygon(center: LatLng, radiusMeters: number, steps = 64) {
  const latR = radiusMeters / 111_320;
  const lngR =
    radiusMeters / (111_320 * Math.cos((center.lat * Math.PI) / 180) || 1);
  const ring: [number, number][] = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * 2 * Math.PI;
    ring.push([
      center.lng + lngR * Math.cos(a),
      center.lat + latR * Math.sin(a),
    ]);
  }
  return ring;
}

/** Translucent radius around a stop (Google `Circle` equivalent). */
export function RadiusCircle({
  center,
  radiusMeters,
  color,
}: {
  center: LatLng;
  radiusMeters: number;
  color: string;
}) {
  const ctx = useMaplibre();
  const id = useLayerId("cc-radius");

  const data = useMemo<GeoJSONData>(
    () => ({
      type: "Feature",
      properties: {},
      geometry: {
        type: "Polygon",
        coordinates: [circlePolygon(center, Math.max(radiusMeters, 1))],
      },
    }),
    [center, radiusMeters],
  );
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    if (!ctx) return;
    const { map } = ctx;
    const fillId = `${id}-fill`;
    const lineId = `${id}-line`;
    const beforeLabels = labelAnchor(map);
    map.addSource(id, { type: "geojson", data: dataRef.current });
    map.addLayer(
      {
        id: fillId,
        type: "fill",
        source: id,
        paint: { "fill-color": color, "fill-opacity": 0.12 },
      },
      beforeLabels,
    );
    map.addLayer(
      {
        id: lineId,
        type: "line",
        source: id,
        paint: { "line-color": color, "line-opacity": 0.45, "line-width": 1 },
      },
      beforeLabels,
    );
    return () => safeRemove(map, [fillId, lineId], id);
  }, [ctx, id, color]);

  useEffect(() => {
    if (!ctx) return;
    const source = ctx.map.getSource(id) as GeoJSONSource | undefined;
    void source?.setData(data);
  }, [ctx, id, data]);

  return null;
}

// ── Fit bounds ──────────────────────────────────────────────────────────

/**
 * Fit the camera to `points` whenever their coordinates change
 * (Google `map.fitBounds(bounds, padding)` equivalent).
 */
export function FitBounds({
  points,
  padding,
  maxGoogleZoom = 17,
}: {
  points: LatLng[];
  padding: number;
  maxGoogleZoom?: number;
}) {
  const ctx = useMaplibre();
  const key = points.map((p) => `${p.lat},${p.lng}`).join("|");
  const pointsRef = useRef(points);
  useEffect(() => {
    pointsRef.current = points;
  }, [points]);

  useEffect(() => {
    if (!ctx || !key) return;
    const pts = pointsRef.current;
    if (!pts.length) return;
    const bounds = new ctx.lib.LngLatBounds();
    pts.forEach((p) => bounds.extend([p.lng, p.lat]));
    ctx.map.fitBounds(bounds, {
      padding,
      maxZoom: maxGoogleZoom - 1,
      duration: prefersReducedMotion() ? 0 : 300,
    });
  }, [ctx, key, padding, maxGoogleZoom]);

  return null;
}

/** Keeps panning inside one city and draws that city's areas. */
export function CityAreaLayer({
  areas,
}: {
  areas: Array<{ id: string; name: string; lat: number; lng: number }>;
}) {
  const ctx = useMaplibre();
  const sourceId = useLayerId("city-areas");
  const layerId = `${sourceId}-dots`;

  useEffect(() => {
    if (!ctx) return;
    const { map, lib } = ctx;
    const data: GeoJSONData = {
      type: "FeatureCollection",
      features: areas.map((area) => ({
        type: "Feature",
        id: area.id,
        properties: { name: area.name },
        geometry: {
          type: "Point",
          coordinates: [area.lng, area.lat],
        },
      })),
    };

    const add = () => {
      if (!map.getStyle()) return;
      if (map.getSource(sourceId)) {
        (map.getSource(sourceId) as GeoJSONSource).setData(data);
      } else {
        map.addSource(sourceId, { type: "geojson", data });
        map.addLayer({
          id: layerId,
          type: "circle",
          source: sourceId,
          paint: {
            "circle-radius": 5,
            "circle-color": "#0F5C4C",
            "circle-stroke-width": 1.5,
            "circle-stroke-color": "#ffffff",
          },
        });
      }
      map.on("click", layerId, onClick);
    };

    const onClick = (event: {
      lngLat: { lng: number; lat: number };
      features?: Array<{ properties?: { name?: string } }>;
    }) => {
      const name = event.features?.[0]?.properties?.name;
      if (!name) return;
      new lib.Popup({ closeButton: false, offset: 8 })
        .setLngLat(event.lngLat)
        .setText(name)
        .addTo(map);
    };

    if (map.isStyleLoaded()) add();
    else map.once("load", add);

    return () => {
      map.off("click", layerId, onClick);
      safeRemove(map, [layerId], sourceId);
    };
  }, [ctx, areas, sourceId, layerId]);

  return null;
}

export function LockCityBounds({
  bounds,
}: {
  /** South-west and north-east as [lat, lng]. */
  bounds: [[number, number], [number, number]];
}) {
  const ctx = useMaplibre();
  const key = `${bounds[0][0]},${bounds[0][1]},${bounds[1][0]},${bounds[1][1]}`;

  useEffect(() => {
    if (!ctx) return;
    const box = new ctx.lib.LngLatBounds(
      [bounds[0][1], bounds[0][0]],
      [bounds[1][1], bounds[1][0]],
    );
    ctx.map.setMaxBounds(box);
  }, [ctx, key, bounds]);

  return null;
}
