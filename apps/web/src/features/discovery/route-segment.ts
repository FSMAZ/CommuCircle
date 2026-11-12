export type LatLng = { lat: number; lng: number };

function haversineMeters(a: LatLng, b: LatLng) {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function closestIndex(path: readonly LatLng[], point: LatLng) {
  let best = 0;
  let bestMeters = Infinity;
  for (let i = 0; i < path.length; i += 1) {
    const meters = haversineMeters(path[i]!, point);
    if (meters < bestMeters) {
      best = i;
      bestMeters = meters;
    }
  }
  return best;
}

export function pathLengthMeters(path: readonly LatLng[]) {
  let total = 0;
  for (let i = 1; i < path.length; i += 1) total += haversineMeters(path[i - 1]!, path[i]!);
  return Math.round(total);
}

/**
 * The part of a stored polyline between two points already on that journey.
 * Missing or broken geometry returns no segment. A straight guide can be
 * drawn, but its length is not reported as a road distance.
 */
export function storedJourney(input: {
  path: readonly LatLng[] | null;
  geometrySource: string | null | undefined;
  board: LatLng | null;
  boardIsRouteStart: boolean;
  alight: LatLng | null;
  alightIsRouteEnd: boolean;
}): {
  fullPath: LatLng[] | null;
  segmentPath: LatLng[] | null;
  segmentMeters: number | null;
  road: boolean;
} {
  const road = input.geometrySource === "osrm";
  const fullPath = input.path && input.path.length >= 2 ? [...input.path] : null;
  if (!fullPath) {
    return { fullPath: null, segmentPath: null, segmentMeters: null, road };
  }

  const startIndex = input.boardIsRouteStart || !input.board ? 0 : closestIndex(fullPath, input.board);
  const endIndex =
    input.alightIsRouteEnd || !input.alight
      ? fullPath.length - 1
      : closestIndex(fullPath, input.alight);
  const from = Math.min(startIndex, endIndex);
  const to = Math.max(startIndex, endIndex);
  const segmentPath = fullPath.slice(from, to + 1);
  if (segmentPath.length < 2 || from === to) {
    return { fullPath, segmentPath: null, segmentMeters: null, road };
  }
  return {
    fullPath,
    segmentPath,
    segmentMeters: road ? pathLengthMeters(segmentPath) : null,
    road,
  };
}

export function formatKm(meters: number) {
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function journeyCaption(input: {
  boardAddress: string;
  alightAddress: string | null;
  segmentMeters: number | null;
  routeMeters: number | null;
  routeSeconds: number | null;
  road: boolean;
}): string {
  const board = input.boardAddress.split(",")[0] || "the boarding stop";
  const alight = input.alightAddress?.split(",")[0] || "the end of this trip";
  const where = `Board at ${board} → leave at ${alight}`;
  if (input.segmentMeters != null) {
    const portion = `${where} · ${formatKm(input.segmentMeters)} of this saved road`;
    if (input.routeMeters != null && input.routeSeconds != null) {
      const minutes = Math.max(1, Math.round(input.routeSeconds / 60));
      return `${portion} · full trip ${formatKm(input.routeMeters)} · ≈ ${minutes} min, no live traffic`;
    }
    return portion;
  }
  if (input.road && input.routeMeters != null && input.routeSeconds != null) {
    const minutes = Math.max(1, Math.round(input.routeSeconds / 60));
    return `${where} · full trip ${formatKm(input.routeMeters)} · ≈ ${minutes} min, no live traffic`;
  }
  if (!input.road) return `${where} · saved line is a guide, not a measured road segment`;
  return where;
}

/** Boarding and leaving points used to slice a stored line. Home is the route start. */
export function segmentEnds(match: {
  stopKind: string;
  stopLat: number;
  stopLng: number;
  alight?: { kind: "stop" | "end"; lat: number | null; lng: number | null } | null;
}) {
  const boardIsRouteStart = match.stopKind === "home";
  const alightPoint =
    match.alight?.kind === "stop" && match.alight.lat != null && match.alight.lng != null
      ? { lat: match.alight.lat, lng: match.alight.lng }
      : null;
  return {
    board: boardIsRouteStart ? null : { lat: match.stopLat, lng: match.stopLng },
    boardIsRouteStart,
    alight: alightPoint,
    alightIsRouteEnd: alightPoint == null,
  };
}
