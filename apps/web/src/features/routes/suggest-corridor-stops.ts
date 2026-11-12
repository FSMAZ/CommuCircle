import {
  getCity,
  nearestCity,
  type CityArea,
  type PakistanCity,
} from "@/features/onboarding/pakistan-geo";
import type { DraftStop, PlacePoint, StopKind } from "@/features/routes/types";

export const AUTO_STOP_PREFIX = "auto-";

export type CorridorSuggestion = {
  id: string;
  kind: StopKind;
  area: CityArea;
  cityName: string;
  address: string;
  lat: number;
  lng: number;
  /** 0…1 progress from home → destination */
  progress: number;
  offsetKm: number;
};

function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

function projectOnSegment(
  p: { lat: number; lng: number },
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  const dx = b.lng - a.lng;
  const dy = b.lat - a.lat;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-12) {
    return { t: 0, closest: a, offsetKm: haversineKm(p, a) };
  }
  const t = Math.max(
    0,
    Math.min(1, ((p.lng - a.lng) * dx + (p.lat - a.lat) * dy) / len2),
  );
  const closest = { lat: a.lat + t * dy, lng: a.lng + t * dx };
  return { t, closest, offsetKm: haversineKm(p, closest) };
}

function nearestAreaInCity(
  city: PakistanCity,
  lat: number,
  lng: number,
): CityArea | undefined {
  let best: CityArea | undefined;
  let bestKm = Infinity;
  for (const area of city.areas) {
    if (!area.precise) continue;
    const km = haversineKm({ lat, lng }, area);
    if (km < bestKm) {
      bestKm = km;
      best = area;
    }
  }
  return best;
}

/** Label a map tap from the local catalog (no Google Geocoding). */
export function placeFromCatalogCoords(
  lat: number,
  lng: number,
): PlacePoint {
  const city = nearestCity(lat, lng, 120);
  if (!city) {
    return {
      address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      lat,
      lng,
      placeId: null,
      radiusMeters: 250,
      arrivalTime: null,
    };
  }
  const area = nearestAreaInCity(city, lat, lng);
  return {
    address: area ? `${area.name}, ${city.name}` : city.name,
    lat,
    lng,
    placeId: null,
    radiusMeters: 250,
    arrivalTime: null,
  };
}

/**
 * Suggest 6–10 intermediate areas along home → destination inside the city.
 * Pure local catalog — no Google Directions / Places.
 */
export function suggestCorridorStops(
  home: PlacePoint,
  destination: PlacePoint,
  opts?: { min?: number; max?: number },
): CorridorSuggestion[] {
  const min = opts?.min ?? 6;
  const max = opts?.max ?? 10;

  const city =
    nearestCity(home.lat, home.lng, 80) ??
    nearestCity(destination.lat, destination.lng, 80);
  if (!city) return [];

  const routeKm = Math.max(
    0.5,
    haversineKm(
      { lat: home.lat, lng: home.lng },
      { lat: destination.lat, lng: destination.lng },
    ),
  );
  // Wider corridor for longer drives; tighter for short hops.
  const corridorKm = Math.min(3.2, Math.max(1.2, routeKm * 0.35));

  type Candidate = CorridorSuggestion & { score: number };
  const candidates: Candidate[] = [];

  for (const area of city.areas) {
    if (!area.precise) continue;
    const nearHome = haversineKm(area, home);
    const nearDest = haversineKm(area, destination);
    if (nearHome < 0.45 || nearDest < 0.45) continue;

    const { t, offsetKm } = projectOnSegment(area, home, destination);
    if (t < 0.1 || t > 0.9) continue;
    if (offsetKm > corridorKm) continue;

    const kind: StopKind = t < 0.55 ? "pickup" : "dropoff";
    const id = `${AUTO_STOP_PREFIX}${area.id}`;
    candidates.push({
      id,
      kind,
      area,
      cityName: city.name,
      address: `${area.name}, ${city.name}`,
      lat: area.lat,
      lng: area.lng,
      progress: t,
      offsetKm,
      score: t * 10 - offsetKm * 2 + (area.precise ? 0.5 : 0),
    });
  }

  candidates.sort((a, b) => a.progress - b.progress || a.offsetKm - b.offsetKm);

  // Spread along the path so we don't pick a cluster of neighbors.
  const picked: Candidate[] = [];
  const minGap = 0.055;
  for (const c of candidates) {
    if (picked.length >= max) break;
    const last = picked[picked.length - 1];
    if (last && c.progress - last.progress < minGap) continue;
    // Avoid near-duplicate names
    if (
      picked.some(
        (p) =>
          p.area.name.toLowerCase() === c.area.name.toLowerCase() ||
          haversineKm(p, c) < 0.35,
      )
    ) {
      continue;
    }
    picked.push(c);
  }

  // If too few after spacing, fill denser.
  if (picked.length < min) {
    for (const c of candidates) {
      if (picked.length >= min) break;
      if (picked.some((p) => p.id === c.id)) continue;
      if (picked.some((p) => haversineKm(p, c) < 0.25)) continue;
      picked.push(c);
    }
    picked.sort((a, b) => a.progress - b.progress);
  }

  return picked.slice(0, max).map(({ score: _s, ...rest }) => rest);
}

export function suggestionsToDraftStops(
  suggestions: CorridorSuggestion[],
  checkedIds: Set<string>,
): DraftStop[] {
  return suggestions
    .filter((s) => checkedIds.has(s.id))
    .map((s) => ({
      clientId: s.id,
      kind: s.kind,
      address: s.address,
      lat: s.lat,
      lng: s.lng,
      placeId: null,
      radiusMeters: 300,
      arrivalTime: null,
      optional: s.kind === "dropoff",
    }));
}

export function mergeAutoStops(
  existing: DraftStop[],
  autoStops: DraftStop[],
): DraftStop[] {
  const manual = existing.filter((s) => !s.clientId.startsWith(AUTO_STOP_PREFIX));
  const pickups = [
    ...autoStops.filter((s) => s.kind === "pickup"),
    ...manual.filter((s) => s.kind === "pickup"),
  ];
  const dropoffs = [
    ...autoStops.filter((s) => s.kind === "dropoff"),
    ...manual.filter((s) => s.kind === "dropoff"),
  ];
  return [...pickups, ...dropoffs];
}

export function cityIdNearPlace(place: PlacePoint | null): string | null {
  if (!place) return null;
  return nearestCity(place.lat, place.lng)?.id ?? null;
}

export function resolveCityName(cityId: string | null) {
  if (!cityId) return null;
  return getCity(cityId)?.name ?? null;
}
