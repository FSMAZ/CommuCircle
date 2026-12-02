import type { NormalizedPlaceSuggestion } from "./nominatim";

/**
 * Photon is built for search-as-you-type and keeps house numbers and
 * local names such as "Korangi No 4". The public host is for this app's
 * own lookups, one person at a time, Pakistan only.
 */
const PHOTON_API = "https://photon.komoot.io/api";
const PAKISTAN_BBOX = "60.8,23.6,77.8,37.1";

type PhotonFeature = {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number | string;
    osm_type?: string;
    osm_key?: string;
    osm_value?: string;
    type?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
  };
};

export function buildPhotonReverseUrl(lat: number, lng: number): string {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    lang: "en",
  });
  return `https://photon.komoot.io/reverse?${params.toString()}`;
}

function metersBetween(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function cleanHouseNumber(value: string | undefined): string | undefined {
  const raw = heardName(value);
  if (!raw) return undefined;
  // Photon sometimes returns filler like "street number 1".
  if (/^(street|house|plot|building)\s*number\b/i.test(raw)) return undefined;
  if (!/\d/.test(raw)) return undefined;
  if (raw.length > 24) return undefined;
  return raw;
}

function cleanStreetName(value: string | undefined): string | undefined {
  const street = heardName(value);
  if (!street) return undefined;
  // Drop plus-code / sector blobs that Photon sometimes puts in "street".
  if (/\+/.test(street)) return undefined;
  if (/sector\s*\d/i.test(street) && street.length > 40) return undefined;
  return street;
}

/**
 * Street / house+street from Photon's nearest feature (within 100m).
 */
export function streetNameNearPin(
  feature: PhotonFeature | undefined,
  lat: number,
  lng: number,
): string | undefined {
  const [featureLng, featureLat] = feature?.geometry?.coordinates ?? [];
  if (typeof featureLat !== "number" || typeof featureLng !== "number") {
    return undefined;
  }
  if (metersBetween(lat, lng, featureLat, featureLng) > 100) return undefined;
  const props = feature?.properties ?? {};
  const street =
    cleanStreetName(props.street) ||
    (props.osm_key === "highway" ? heardName(props.name) : undefined);
  const house = cleanHouseNumber(props.housenumber);
  if (house && street) return `${house} ${street}`;
  if (house) return `House ${house}`;
  return street;
}

const PLACE_OSM_KEYS = new Set([
  "amenity",
  "shop",
  "tourism",
  "leisure",
  "building",
  "historic",
  "office",
  "craft",
  "healthcare",
]);

/**
 * House / plot number from Photon reverse (within ~60m).
 * Used so a residential pin stays "B178…" instead of the mosque next door.
 */
export function houseNumberNearPin(
  feature: PhotonFeature | undefined,
  lat: number,
  lng: number,
): string | undefined {
  const [featureLng, featureLat] = feature?.geometry?.coordinates ?? [];
  if (typeof featureLat !== "number" || typeof featureLng !== "number") {
    return undefined;
  }
  if (metersBetween(lat, lng, featureLat, featureLng) > 60) return undefined;
  const props = feature?.properties ?? {};
  const house = cleanHouseNumber(props.housenumber);
  if (!house) return undefined;
  const street = cleanStreetName(props.street);
  if (street) return `${house} ${street}`;
  return `House ${house}`;
}

/**
 * Named place (mosque, shop, hall…) from Photon reverse.
 * Houses return house+street; amenities only when the pin is on that place.
 */
export function placeNameNearPin(
  feature: PhotonFeature | undefined,
  lat: number,
  lng: number,
): string | undefined {
  const [featureLng, featureLat] = feature?.geometry?.coordinates ?? [];
  if (typeof featureLat !== "number" || typeof featureLng !== "number") {
    return undefined;
  }
  const meters = metersBetween(lat, lng, featureLat, featureLng);
  const props = feature?.properties ?? {};
  const key = props.osm_key ?? "";
  const house = cleanHouseNumber(props.housenumber);
  const street = cleanStreetName(props.street);

  // Residential pin: never promote a nearby office/school name over the house no.
  if (props.type === "house" || house) {
    if (meters > 60) return undefined;
    if (house && street) return `${house} ${street}`;
    if (house) return `House ${house}`;
    return undefined;
  }

  if (!PLACE_OSM_KEYS.has(key)) return undefined;
  // Amenity / shop must be on the pin, not "nearby in the sector".
  if (meters > 50) return undefined;
  const name = heardName(props.name);
  if (!name) return undefined;
  if (/^(mosque|masjid|shop|store|building|house|park)$/i.test(name)) {
    return undefined;
  }
  return name;
}

export function buildPhotonSearchUrl(
  query: string,
  limit: number,
  opts?: { bbox?: string | null },
): string {
  const params = new URLSearchParams({
    q: query.trim(),
    limit: String(Math.min(Math.max(limit, 1), 12)),
    bbox: opts?.bbox?.trim() || PAKISTAN_BBOX,
  });
  if (!/[\u0600-\u06FF]/.test(query)) params.set("lang", "en");
  return `${PHOTON_API}?${params.toString()}`;
}

function isPlusCode(value: string): boolean {
  return /^[23456789CFGHJMPQRVWX]{4,}\+[23456789CFGHJMPQRVWX]{2,}/i.test(
    value.replace(/\s/g, ""),
  );
}

function heardName(value: string | undefined): string | undefined {
  const text = value?.replace(/\s+/g, " ").trim();
  if (!text || isPlusCode(text) || /^unnamed\b/i.test(text)) return undefined;
  return text;
}

function uniqueParts(parts: Array<string | undefined>): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    const text = part?.replace(/\s+/g, " ").trim();
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(text);
  }
  return out;
}

export function normalizePhotonFeatures(
  features: PhotonFeature[],
): NormalizedPlaceSuggestion[] {
  const results: NormalizedPlaceSuggestion[] = [];
  const seen = new Set<string>();
  for (const feature of features) {
    const [lng, lat] = feature.geometry?.coordinates ?? [];
    if (typeof lat !== "number" || typeof lng !== "number") continue;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const props = feature.properties ?? {};
    const house = [props.housenumber, props.street].filter(Boolean).join(" ");
    const placeName = heardName(props.name) || heardName(house);
    const cityName = heardName(props.city) || heardName(props.county);
    if (!placeName || !cityName) continue;
    const parts = uniqueParts([placeName, cityName, "Pakistan"]);
    if (parts.length < 2) continue;
    const label = parts.join(", ");
    const key = `${label.toLowerCase()}|${lat.toFixed(4)}|${lng.toFixed(4)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({
      id: `photon:${props.osm_type ?? "x"}:${props.osm_id ?? `${lat},${lng}`}`,
      label,
      lat,
      lng,
      city: props.city || props.county || undefined,
      area: props.district || props.street || props.name || undefined,
      source: "nominatim",
    });
  }
  return results;
}

/** A short place name such as "Korangi", not a house or street number. */
export function isBroadAreaQuery(query: string): boolean {
  const q = query.trim();
  if (q.length < 3 || q.length > 32) return false;
  if (/\d/.test(q)) return false;
  if (q.split(/\s+/).length > 3) return false;
  if (
    /\b(house|plot|street|st|road|rd|gali|lane|shop|flat|sector|block|phase)\b/i.test(
      q,
    )
  ) {
    return false;
  }
  return true;
}

/** Keep "Korangi 4" and "Korangi No.2.5". Skip "34-1" when the asked number is 1. */
export function titleMatchesAreaNumber(
  title: string,
  area: string,
  number: string,
): boolean {
  if (!title.toLowerCase().includes(area.trim().toLowerCase())) return false;
  const tokens = title.match(/\d+(?:[./-]\d+)*/g) ?? [];
  return tokens.some(
    (token) =>
      token === number ||
      token.startsWith(`${number}.`) ||
      token.startsWith(`${number}/`),
  );
}

export function pickNumberedAreaHits<T extends { label: string }>(
  area: string,
  number: string,
  hits: T[],
  limit = 2,
): T[] {
  const picked: T[] = [];
  for (const hit of hits) {
    const title = (hit.label.split(",")[0] ?? hit.label).trim();
    if (!titleMatchesAreaNumber(title, area, number)) continue;
    picked.push(hit);
    if (picked.length >= limit) break;
  }
  return picked;
}

export function mergePhotonResults(
  primary: NormalizedPlaceSuggestion[],
  extra: NormalizedPlaceSuggestion[],
): NormalizedPlaceSuggestion[] {
  const seen = new Set<string>();
  const merged: NormalizedPlaceSuggestion[] = [];
  for (const item of [...primary, ...extra]) {
    const key = `${item.label.toLowerCase()}|${item.lat.toFixed(4)}|${item.lng.toFixed(4)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }
  return merged;
}

function titleOf(label: string): string {
  return (label.split(",")[0] ?? label).trim();
}

function firstNumber(label: string): number {
  const match = titleOf(label).match(/\d+/);
  return match ? Number(match[0]) : 9000;
}

/**
 * Parent area first, then numbered parts (Korangi 1, 2, 3…) in order,
 * then the other places that mention the name.
 */
export function rankAreaPlaces<T extends { label: string }>(
  query: string,
  places: T[],
): T[] {
  if (!isBroadAreaQuery(query)) return places;
  const q = query.trim().toLowerCase();
  const score = (label: string) => {
    const title = titleOf(label).toLowerCase();
    if (title === q) return 0;
    if (title.includes(q) && /\d/.test(title)) return 1000 + firstNumber(label);
    if (label.toLowerCase().includes(q)) return 5000 + firstNumber(label);
    return 8000;
  };
  return [...places].sort(
    (a, b) => score(a.label) - score(b.label) || a.label.localeCompare(b.label),
  );
}
