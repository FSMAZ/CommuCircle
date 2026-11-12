import type { BoardingPoint } from "@/features/geo/boarding-points-api";
import type { BoardingCatalog } from "@/features/geo/boarding-catalog";
import type { PredefinedStopMarker } from "@/features/routes/map/leaflet-route-map";

export type ViewportBbox = {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
  zoom: number;
  /** Map container pixels — used to cap pin count to visible screen area. */
  widthPx?: number;
  heightPx?: number;
};

/**
 * Boarding pins appear from this zoom upward.
 * Below: map stays clean with area/street labels only.
 */
export const MIN_BOARDING_PIN_ZOOM = 14;

/** Default zoom when opening the route map over Karachi. */
export const DEFAULT_ROUTE_MAP_ZOOM = 14;

/** Max auto-fit zoom — avoids jumping too close or too far. */
export const ROUTE_FIT_MAX_ZOOM = 16;

export type StopCluster = {
  id: string;
  lat: number;
  lng: number;
  count: number;
};

export type ViewportStopLayer = {
  pins: PredefinedStopMarker[];
  clusters: StopCluster[];
};

function tooClose(
  p: { lat: number; lng: number },
  occupied: Array<{ lat: number; lng: number }>,
  deg: number,
) {
  return occupied.some(
    (o) => Math.abs(o.lat - p.lat) < deg && Math.abs(o.lng - p.lng) < deg,
  );
}

/** Pin budget scales with screen size (mobile vs desktop). */
function maxPinsForScreen(bbox: ViewportBbox): number {
  const zoom = bbox.zoom;
  if (zoom < MIN_BOARDING_PIN_ZOOM) return 0;

  const w = bbox.widthPx ?? 360;
  const h = bbox.heightPx ?? 480;
  const area = w * h;

  const byArea = Math.floor(area / 9000);
  const byZoom =
    zoom < 14.5 ? 8 : zoom < 15 ? 14 : zoom < 16 ? 22 : zoom < 17 ? 30 : 38;

  return Math.min(byZoom, Math.max(8, byArea));
}

function occupyDegrees(zoom: number): number {
  if (zoom < 14.5) return 0.003;
  if (zoom < 15.5) return 0.002;
  if (zoom < 16.5) return 0.0012;
  return 0.0008;
}

function pinToMarker(p: BoardingPoint): PredefinedStopMarker {
  return {
    id: p.id,
    lat: p.lat,
    lng: p.lng,
    label: p.name,
    sublabel: p.district ?? "Karachi",
  };
}

/**
 * Viewport-only boarding pins — no clusters, no counts.
 * Only stops inside the current map frame; pan away and they disappear.
 */
export function layerForViewport(
  catalog: BoardingCatalog,
  bbox: ViewportBbox,
  occupied: Array<{ lat: number; lng: number }> = [],
): ViewportStopLayer {
  const zoom = bbox.zoom;
  if (zoom < MIN_BOARDING_PIN_ZOOM) {
    return { pins: [], clusters: [] };
  }

  const inView = catalog.queryViewport(bbox);
  if (!inView.length) return { pins: [], clusters: [] };

  const occupyDeg = occupyDegrees(zoom);
  const maxPins = maxPinsForScreen(bbox);

  inView.sort((a, b) => {
    const ap = a.precise ? 1 : 0;
    const bp = b.precise ? 1 : 0;
    if (bp !== ap) return bp - ap;
    return a.name.length - b.name.length;
  });

  const pins: PredefinedStopMarker[] = [];
  const placed: Array<{ lat: number; lng: number }> = [...occupied];

  for (const p of inView) {
    if (pins.length >= maxPins) break;
    if (tooClose(p, placed, occupyDeg)) continue;
    if (tooClose(p, occupied, occupyDeg)) continue;
    pins.push(pinToMarker(p));
    placed.push(p);
  }

  return { pins, clusters: [] };
}
