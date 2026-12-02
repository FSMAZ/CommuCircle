export type NominatimSearchResult = {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  type?: string;
  class?: string;
  name?: string;
  address?: Record<string, string>;
};

export type NormalizedPlaceSuggestion = {
  id: string;
  label: string;
  lat: number;
  lng: number;
  city?: string;
  area?: string;
  source: "nominatim";
};

const PAKISTAN_VIEWBOX = "60.5,37.5,77.5,23.5";

export function buildNominatimSearchUrl(
  query: string,
  limit: number,
  opts?: { viewbox?: string | null },
): string {
  const params = new URLSearchParams({
    q: query.trim(),
    format: "json",
    addressdetails: "1",
    limit: String(Math.min(Math.max(limit, 1), 10)),
    countrycodes: "pk",
    bounded: "1",
    viewbox: opts?.viewbox?.trim() || PAKISTAN_VIEWBOX,
  });
  return `https://nominatim.openstreetmap.org/search?${params.toString()}`;
}

export function normalizeNominatimResult(
  item: NominatimSearchResult,
): NormalizedPlaceSuggestion | null {
  const lat = Number.parseFloat(item.lat);
  const lng = Number.parseFloat(item.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const address = item.address ?? {};
  const city =
    address.city ||
    address.town ||
    address.village ||
    address.municipality ||
    address.county;
  const house = [address.house_number, address.road].filter(Boolean).join(" ");
  const area =
    address.neighbourhood ||
    address.suburb ||
    address.quarter ||
    address.residential ||
    item.name;

  const labelParts = [house, area, city, address.state, "Pakistan"].filter(
    (part): part is string => Boolean(part && part.trim()),
  );
  const unique = [...new Set(labelParts.map((part) => part.trim()))];
  const label =
    unique.length >= 2
      ? unique.slice(0, 5).join(", ")
      : item.display_name.split(",").slice(0, 4).join(", ").trim();

  if (!label) return null;

  return {
    id: `nominatim:${item.place_id}`,
    label,
    lat,
    lng,
    city: city || undefined,
    area: area || undefined,
    source: "nominatim",
  };
}

export type NominatimReverseResult = {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
  category?: string;
  class?: string;
  type?: string;
  address?: Record<string, string>;
};

function heardPlaceName(value: string | undefined): string | undefined {
  const text = value?.replace(/\s+/g, " ").trim();
  if (!text) return undefined;
  if (/^[23456789CFGHJMPQRVWX]{4,}\+[23456789CFGHJMPQRVWX]{2,}/i.test(text.replace(/\s/g, ""))) {
    return undefined;
  }
  if (/^unnamed\b/i.test(text)) return undefined;
  return text;
}

/** OSM stores Karachi as "Karachi Division". That is the division, not the city. */
export function cleanAdminCity(value: string | undefined): string | undefined {
  const text = heardPlaceName(value);
  if (!text) return undefined;
  return text.replace(/\s+division$/i, "").trim() || undefined;
}

function looseSamePlace(a: string, b: string): boolean {
  const words = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06ff]+/g, " ")
      .split(" ")
      .filter(
        (word) =>
          word &&
          !["town", "sector", "block", "no", "number", "district"].includes(word),
      );
  const left = words(a);
  const right = words(b);
  if (!left.length || !right.length) return false;
  const rightSet = new Set(right);
  const leftSet = new Set(left);
  return (
    left.every((word) => rightSet.has(word)) ||
    right.every((word) => leftSet.has(word))
  );
}

function bestLocality(address: Record<string, string>): string | undefined {
  const keys = [
    "residential",
    "quarter",
    "city_block",
    "allotments",
    "neighbourhood",
    "suburb",
    "hamlet",
  ];
  let best: string | undefined;
  let bestScore = -1;
  for (const key of keys) {
    const name = heardPlaceName(address[key]);
    if (!name) continue;
    let score = name.length;
    if (/\d/.test(name)) score += 40;
    if (/sector|block|phase|precinct|scheme|extension|society/i.test(name)) {
      score += 30;
    }
    if (/colony|nagar|abad|muhalla|mohalla|goth/i.test(name)) score += 10;
    if (score > bestScore) {
      best = name;
      bestScore = score;
    }
  }
  return best;
}

function broaderArea(
  address: Record<string, string>,
  local: string | undefined,
  city: string | undefined,
): string | undefined {
  const keys = local
    ? ["neighbourhood", "suburb"]
    : ["neighbourhood", "suburb", "town", "village"];
  for (const key of keys) {
    const name = heardPlaceName(address[key]);
    if (!name) continue;
    if (/district$/i.test(name)) continue;
    if (local && looseSamePlace(name, local)) continue;
    if (city && looseSamePlace(name, city)) continue;
    return name;
  }
  return undefined;
}

const POI_CATEGORIES = new Set([
  "amenity",
  "shop",
  "tourism",
  "leisure",
  "building",
  "historic",
  "office",
  "craft",
  "healthcare",
  "club",
  "place_of_worship",
]);

function amenityName(
  address: Record<string, string>,
  feature?: { name?: string; category?: string; type?: string },
): string | undefined {
  for (const key of [
    "amenity",
    "shop",
    "tourism",
    "leisure",
    "building",
    "office",
    "historic",
    "craft",
  ]) {
    const name = heardPlaceName(address[key]);
    if (name && !/^(yes|no|mosque|masjid|shop|building)$/i.test(name)) {
      return name;
    }
  }
  if (
    feature?.name &&
    (POI_CATEGORIES.has(feature.category ?? "") ||
      POI_CATEGORIES.has(feature.type ?? ""))
  ) {
    return heardPlaceName(feature.name);
  }
  return undefined;
}

/** Street / POI, sector, and city for a pin. Skips division names and plus codes. */
export function formatPinAddress(
  address: Record<string, string>,
  feature?: { name?: string; category?: string; type?: string },
): { label: string; hasStreet: boolean; hasPoi: boolean; hasHouse: boolean } {
  const featureStreet =
    feature?.category === "highway" ? heardPlaceName(feature.name) : undefined;
  const road = heardPlaceName(address.road) || featureStreet;
  const houseNumber = heardPlaceName(address.house_number);
  const street = [houseNumber, road].filter(Boolean).join(" ");
  const poi = amenityName(address, feature);
  const city =
    cleanAdminCity(address.city) ||
    heardPlaceName(address.town) ||
    heardPlaceName(address.village) ||
    heardPlaceName(address.municipality) ||
    cleanAdminCity(address.county);
  const local = bestLocality(address);
  const broader = broaderArea(address, local, city);
  const parts: string[] = [];
  // Landmark / shop / mosque first, then house+street, then sector.
  for (const part of [poi, street, local, broader, city]) {
    if (!part) continue;
    if (parts.some((existing) => looseSamePlace(existing, part))) continue;
    parts.push(part);
  }
  return {
    label: parts.slice(0, 4).join(", "),
    hasStreet: Boolean(road),
    hasPoi: Boolean(poi),
    hasHouse: Boolean(houseNumber),
  };
}

/** House / plot style labels (B178, C-243, House 12…) — not a shop or mosque. */
export function looksLikeHouseLabel(value: string | undefined): boolean {
  const text = value?.trim() ?? "";
  if (!text) return false;
  if (/^(house|plot|flat|apt\.?|apartment)\s*#?\s*[a-z]?\d/i.test(text)) {
    return true;
  }
  // Pakistani plot/house ids: B178, C-243, A 12, 12-A
  if (/^[A-Za-z]\s*-?\s*\d{1,5}[A-Za-z]?\b/.test(text)) return true;
  if (/^\d{1,5}[A-Za-z]?\s+(street|st|road|rd|gali|lane|avenue|plot)\b/i.test(text)) {
    return true;
  }
  return false;
}

/** True when the label is only a broad sector/suburb with no street or place. */
export function isCoarseSectorLabel(label: string): boolean {
  const first = label.split(",")[0]?.trim() ?? "";
  if (!first) return true;
  if (looksLikeHouseLabel(first)) return false;
  if (/\d/.test(first) && /\b(street|st|road|rd|gali|lane|avenue|plot|house)\b/i.test(first)) {
    return false;
  }
  return /\b(sector|block|phase|scheme|extension|town|colony|area)\b/i.test(
    first,
  );
}

export function mergeStreetIntoLabel(
  label: string,
  street: string | undefined,
): string {
  const name = heardPlaceName(street);
  if (!name) return label;
  if (!label) return name;
  if (label.toLowerCase().includes(name.toLowerCase())) return label;
  const first = label.split(",")[0]?.trim() ?? "";
  if (first && looseSamePlace(first, name)) return label;
  return [name, label].join(", ");
}

export function buildNominatimReverseUrl(lat: number, lng: number): string {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    format: "json",
    addressdetails: "1",
    // 18 = building / amenity detail when OSM has it.
    zoom: "18",
    extratags: "1",
  });
  return `https://nominatim.openstreetmap.org/reverse?${params.toString()}`;
}

export function normalizeNominatimReverse(
  item: NominatimReverseResult,
  pin?: { lat: number; lng: number },
): NormalizedPlaceSuggestion | null {
  const parsedLat = Number.parseFloat(item.lat);
  const parsedLng = Number.parseFloat(item.lon);
  const lat = pin && Number.isFinite(pin.lat) ? pin.lat : parsedLat;
  const lng = pin && Number.isFinite(pin.lng) ? pin.lng : parsedLng;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const address = item.address ?? {};
  const formatted = formatPinAddress(address, {
    name: item.name,
    category: item.category ?? item.class,
    type: item.type,
  });
  const label =
    formatted.label ||
    item.display_name.split(",").slice(0, 3).join(", ").trim();
  if (!label) return null;

  const city =
    cleanAdminCity(address.city) ||
    heardPlaceName(address.town) ||
    heardPlaceName(address.village) ||
    cleanAdminCity(address.county);

  return {
    id: `nominatim:rev:${item.place_id}`,
    label,
    lat,
    lng,
    city: city || undefined,
    area: bestLocality(address),
    source: "nominatim",
  };
}

export function normalizeNominatimResults(
  items: NominatimSearchResult[],
): NormalizedPlaceSuggestion[] {
  const seen = new Set<string>();
  const results: NormalizedPlaceSuggestion[] = [];
  for (const item of items) {
    const normalized = normalizeNominatimResult(item);
    if (!normalized) continue;
    const key = `${normalized.label.toLowerCase()}|${normalized.lat.toFixed(4)}|${normalized.lng.toFixed(4)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(normalized);
  }
  return results;
}
