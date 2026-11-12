import type { BoardingPoint } from "@/features/geo/boarding-points-api";
import { loadKarachiBoardingCatalog } from "@/features/geo/boarding-points-api";
import korangiLandhi from "@/features/geo/data/korangi-landhi-corridor.json";
import type { PlaceSuggestion } from "@/features/location/types";
import type { DraftStop, PlacePoint } from "@/features/routes/types";

export type CorridorBoardingPoint = BoardingPoint & {
  corridorId?: string | null;
  sequence?: number | null;
};

function toCorridorPoint(p: BoardingPoint): CorridorBoardingPoint {
  return {
    ...p,
    corridorId: p.corridorId ?? undefined,
    sequence: p.sequence ?? undefined,
  };
}

export const CORRIDOR_CATALOG: CorridorBoardingPoint[] =
  korangiLandhi as CorridorBoardingPoint[];

const CORRIDOR_BY_ID = new Map(
  CORRIDOR_CATALOG.map((p) => [p.id, p]),
);

function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9/]+/g, " ")
    .trim();
}

/** Merge corridor precision stops into the boarding catalog (corridor wins on id). */
export function mergeCorridorIntoCatalog(
  catalog: Iterable<BoardingPoint>,
): Map<string, CorridorBoardingPoint> {
  const map = new Map<string, CorridorBoardingPoint>();
  for (const p of catalog) map.set(p.id, toCorridorPoint(p));
  for (const p of CORRIDOR_CATALOG) map.set(p.id, p);
  return map;
}

export function corridorPointById(id: string): CorridorBoardingPoint | undefined {
  return CORRIDOR_BY_ID.get(id);
}

/** Resolve a saved stop label to real Karachi coordinates (corridor + catalog). */
export function resolveBoardingStopByAddress(address: string): {
  lat: number;
  lng: number;
  id: string | null;
} | null {
  const trimmed = address.trim();
  if (!trimmed) return null;

  const corridor = matchPlaceToCorridorStop(
    {
      address: trimmed,
      lat: 0,
      lng: 0,
      placeId: null,
      radiusMeters: 250,
      arrivalTime: null,
    },
    null,
  );
  if (corridor) {
    return { lat: corridor.lat, lng: corridor.lng, id: corridor.id };
  }

  const catalog = loadKarachiBoardingCatalog();
  const addr = norm(trimmed);
  const head = norm(trimmed.split(",")[0] ?? "");
  let best: BoardingPoint | null = null;
  let bestScore = 0;

  for (const p of catalog.values()) {
    const name = norm(p.name);
    let score = 0;
    if (addr.includes(name) || name.includes(addr)) {
      score = Math.min(name.length, addr.length) + 12;
    } else if (head.length > 3 && (name.includes(head) || head.includes(name))) {
      score = head.length + 4;
    }
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }

  if (best && bestScore >= 6) {
    return { lat: best.lat, lng: best.lng, id: best.id };
  }
  return null;
}

/** Match a place or boarding id to a corridor stop. */
export function matchPlaceToCorridorStop(
  place: PlacePoint | null | undefined,
  placeId?: string | null,
): CorridorBoardingPoint | undefined {
  if (placeId && CORRIDOR_BY_ID.has(placeId)) {
    return CORRIDOR_BY_ID.get(placeId);
  }
  if (!place) return undefined;
  const addr = norm(place.address);
  for (const p of CORRIDOR_CATALOG) {
    const name = norm(p.name);
    if (addr.includes(name) || name.includes(addr.split(" ")[0] ?? "")) {
      return p;
    }
  }
  return undefined;
}

export function corridorStopsBetween(
  start: CorridorBoardingPoint,
  end: CorridorBoardingPoint,
  includeEndpoints = false,
): CorridorBoardingPoint[] {
  if (start.corridorId !== end.corridorId) return [];
  const lo = Math.min(start.sequence ?? 0, end.sequence ?? 0);
  const hi = Math.max(start.sequence ?? 0, end.sequence ?? 0);
  return CORRIDOR_CATALOG.filter((p) => {
    if (p.corridorId !== start.corridorId) return false;
    const seq = p.sequence ?? 0;
    if (includeEndpoints) return seq >= lo && seq <= hi;
    return seq > lo && seq < hi;
  }).sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));
}

export function corridorPointToDraftStop(p: CorridorBoardingPoint): DraftStop {
  return {
    clientId: p.id,
    kind: "pickup",
    address: `${p.name}, Karachi`,
    lat: p.lat,
    lng: p.lng,
    placeId: p.id,
    radiusMeters: 220,
    arrivalTime: null,
    optional: false,
  };
}

/** Replace corridor-sourced stops with the slice between start and end. */
export function applyCorridorSliceToStops(
  existing: DraftStop[],
  start: CorridorBoardingPoint,
  end: CorridorBoardingPoint,
): DraftStop[] {
  const corridorIds = new Set(CORRIDOR_CATALOG.map((p) => p.id));
  const manual = existing.filter((s) => !corridorIds.has(s.clientId));
  const between = corridorStopsBetween(start, end, false).map(corridorPointToDraftStop);
  return [...between, ...manual].sort((a, b) => {
    const sa = CORRIDOR_BY_ID.get(a.clientId)?.sequence ?? 999;
    const sb = CORRIDOR_BY_ID.get(b.clientId)?.sequence ?? 999;
    return sa - sb;
  });
}

/** Insert a corridor pin click in sequence; keep manual stops. */
export function insertCorridorStop(
  existing: DraftStop[],
  point: CorridorBoardingPoint,
): DraftStop[] {
  if (existing.some((s) => s.clientId === point.id)) return existing;
  const next = [...existing, corridorPointToDraftStop(point)];
  return next.sort((a, b) => {
    const sa = CORRIDOR_BY_ID.get(a.clientId)?.sequence ?? a.lat * 1000 + a.lng;
    const sb = CORRIDOR_BY_ID.get(b.clientId)?.sequence ?? b.lat * 1000 + b.lng;
    return sa - sb;
  });
}

/** Stops inside the current map viewport (strict — no extra padding). */
/** Local search for corridor landmark names (4 Number, Landhi, …). */
export function searchCorridorPlaces(query: string, limit = 8): PlaceSuggestion[] {
  const q = norm(query);
  if (q.length < 1) return [];
  return CORRIDOR_CATALOG.filter((p) => norm(p.name).includes(q))
    .slice(0, limit)
    .map((p) => ({
      id: p.id,
      label: `${p.name}, Karachi`,
      subtitle: p.district ?? "Corridor stop",
      lat: p.lat,
      lng: p.lng,
      source: "catalog" as const,
    }));
}

export function filterCatalogToViewport(
  catalog: Iterable<CorridorBoardingPoint>,
  bbox: { minLat: number; maxLat: number; minLng: number; maxLng: number },
): CorridorBoardingPoint[] {
  return [...catalog].filter(
    (p) =>
      p.lat >= bbox.minLat &&
      p.lat <= bbox.maxLat &&
      p.lng >= bbox.minLng &&
      p.lng <= bbox.maxLng,
  );
}
