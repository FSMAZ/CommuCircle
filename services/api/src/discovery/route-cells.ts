/**
 * Coarse geographic index for Captain routes, so ride search reads only the routes
 * near the rider instead of the whole table.
 *
 * The grid is deliberately coarse (about 2.8 km cells) and generous: a route is
 * filed under every cell its road line passes through **plus the ring around
 * them**, and a search looks at the rider's cell **plus its ring**. Any route whose
 * line passes within one cell (≈ 2.8 km) of the rider is always found, and usually
 * routes up to ≈ 5–8 km away. That is a superset of what scoreRouteForRider accepts
 * on geometry (boarding within 3.5–5 km), so the index narrows the candidates
 * without ever dropping a match the scoring would keep.
 */
import { decodePolyline } from "../routing/osrm";

/** Cell height in degrees of latitude (~2.78 km). */
export const CELL_LAT_DEG = 0.025;
/** Cell width in degrees of longitude (~2.5 km at Karachi, ~2.2 km at Peshawar). */
export const CELL_LNG_DEG = 0.0275;
/** Distance between samples along a road line; well under one cell. */
const SAMPLE_STEP_M = 600;

export type CellPoint = { lat: number; lng: number };

export function gridCell(lat: number, lng: number): { x: number; y: number } {
  return { x: Math.floor(lng / CELL_LNG_DEG), y: Math.floor(lat / CELL_LAT_DEG) };
}

export function cellKey(x: number, y: number): string {
  return `${x}:${y}`;
}

/** The cell of a point and the ring of eight around it. */
export function cellWithRing(lat: number, lng: number, rings = 1): string[] {
  const { x, y } = gridCell(lat, lng);
  const out: string[] = [];
  for (let dx = -rings; dx <= rings; dx += 1) {
    for (let dy = -rings; dy <= rings; dy += 1) out.push(cellKey(x + dx, y + dy));
  }
  return out;
}

function metres(a: CellPoint, b: CellPoint): number {
  const r = 6_371_000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(h));
}

function valid(p: CellPoint): boolean {
  return Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
}

/** The road line of a route: the stored polyline, else home → stops → destination. */
export function routeLine(route: {
  homeLat: number;
  homeLng: number;
  destLat: number;
  destLng: number;
  encodedPolyline?: string | null;
  stops?: Array<{ lat: number; lng: number }>;
}): CellPoint[] {
  const anchors: CellPoint[] = [
    { lat: route.homeLat, lng: route.homeLng },
    ...(route.stops ?? []).map((s) => ({ lat: s.lat, lng: s.lng })),
    { lat: route.destLat, lng: route.destLng },
  ];
  let line: CellPoint[] = [];
  if (route.encodedPolyline) {
    try {
      line = decodePolyline(route.encodedPolyline).map(([lng, lat]) => ({ lat, lng }));
    } catch {
      line = [];
    }
  }
  return (line.length >= 2 ? line : anchors).filter(valid);
}

/** Every cell (with its ring) a route's line passes through. */
export function routeCells(route: Parameters<typeof routeLine>[0]): string[] {
  const line = routeLine(route);
  const cells = new Set<string>();
  // Home, stops and destination are pickup points even where the stored road skips past them.
  const anchors = [
    { lat: route.homeLat, lng: route.homeLng },
    ...(route.stops ?? []),
    { lat: route.destLat, lng: route.destLng },
  ].filter(valid);
  const add = (p: CellPoint) => {
    for (const k of cellWithRing(p.lat, p.lng)) cells.add(k);
  };
  for (let i = 0; i < line.length; i += 1) {
    const a = line[i]!;
    add(a);
    const b = line[i + 1];
    if (!b) continue;
    const steps = Math.min(400, Math.floor(metres(a, b) / SAMPLE_STEP_M));
    for (let s = 1; s <= steps; s += 1) {
      const t = s / (steps + 1);
      add({ lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t });
    }
  }
  for (const p of anchors) add(p);
  return [...cells];
}
