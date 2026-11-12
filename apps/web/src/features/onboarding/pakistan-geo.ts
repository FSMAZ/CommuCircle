import locations from "@/features/onboarding/data/pakistan-locations.json";
import {
  LEGACY_CITIES,
  PROVINCE_CENTERS,
} from "@/features/onboarding/pakistan-geo-legacy";

/** Slug city id (legacy 12-city ids still work: karachi, lahore, …). */
export type CityId = string;

export type CityArea = {
  id: string;
  name: string;
  aliases: string[];
  lat: number;
  lng: number;
  /** True when lat/lng came from a known landmark, not province fallback. */
  precise?: boolean;
};

export type PakistanCity = {
  id: CityId;
  name: string;
  province: string;
  provinceId: string;
  center: { lat: number; lng: number };
  /** False when the centre is only a guess near the province, not a real pin. */
  centerIsKnown: boolean;
  areas: CityArea[];
};

export type PakistanProvince = {
  id: string;
  name: string;
  cities: PakistanCity[];
};

type RawLocation = {
  province: string;
  city: string;
  area?: string[];
};

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function normalizeKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[–—−]/g, "-")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hashOffset(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) | 0;
  const n = Math.abs(h);
  return {
    lat: ((n % 1000) / 1000 - 0.5) * 0.08,
    lng: (((n / 1000) % 1000) / 1000 - 0.5) * 0.08,
  };
}

const legacyByName = new Map(
  LEGACY_CITIES.map((c) => [normalizeKey(c.name), c] as const),
);

function matchLegacyArea(
  cityName: string,
  areaName: string,
): { lat: number; lng: number; aliases: string[] } | null {
  const legacy = legacyByName.get(normalizeKey(cityName));
  if (!legacy) return null;
  const q = normalizeKey(areaName);
  const hit = legacy.areas.find((a) => {
    const name = normalizeKey(a.name);
    if (name === q) return true;
    return (a.aliases ?? []).some((al) => normalizeKey(al) === q);
  });
  if (!hit) return null;
  return { lat: hit.lat, lng: hit.lng, aliases: hit.aliases ?? [] };
}

function buildCatalog() {
  const raw = locations as RawLocation[];
  const provinceMap = new Map<string, PakistanProvince>();
  const cities: PakistanCity[] = [];

  for (const row of raw) {
    const provinceName = row.province.trim();
    const provinceId = slugify(provinceName);
    const cityName = row.city.trim();
    const cityId = slugify(cityName);
    const areaNames = (row.area?.length ? row.area : [cityName]).map((x) =>
      x.trim(),
    );

    let province = provinceMap.get(provinceId);
    if (!province) {
      province = { id: provinceId, name: provinceName, cities: [] };
      provinceMap.set(provinceId, province);
    }

    const legacy = legacyByName.get(normalizeKey(cityName));
    const provinceCenter =
      PROVINCE_CENTERS[provinceName] ?? { lat: 30.4, lng: 69.3 };
    const jitter = hashOffset(cityId);
    const center = legacy?.center ?? {
      lat: provinceCenter.lat + jitter.lat,
      lng: provinceCenter.lng + jitter.lng,
    };

    const seen = new Set<string>();
    const areas: CityArea[] = [];
    for (const areaName of areaNames) {
      if (!areaName) continue;
      const areaId = `${cityId}-${slugify(areaName)}`;
      if (seen.has(areaId)) continue;
      seen.add(areaId);
      const matched = matchLegacyArea(cityName, areaName);
      const areaJitter = hashOffset(areaId);
      areas.push({
        id: areaId,
        name: areaName,
        aliases: matched?.aliases ?? [],
        lat: matched?.lat ?? center.lat + areaJitter.lat * 0.35,
        lng: matched?.lng ?? center.lng + areaJitter.lng * 0.35,
        precise: Boolean(matched),
      });
    }

    // Keep precise legacy landmarks that are missing from the catalog list.
    if (legacy) {
      for (const la of legacy.areas) {
        const already = areas.some(
          (a) => normalizeKey(a.name) === normalizeKey(la.name),
        );
        if (already) continue;
        areas.push({
          id: la.id,
          name: la.name,
          aliases: la.aliases ?? [],
          lat: la.lat,
          lng: la.lng,
          precise: true,
        });
      }
    }

    const city: PakistanCity = {
      id: cityId,
      name: cityName,
      province: provinceName,
      provinceId,
      center,
      centerIsKnown: Boolean(legacy?.center),
      areas: areas.sort((x, y) => x.name.localeCompare(y.name)),
    };
    province.cities.push(city);
    cities.push(city);
  }

  for (const p of provinceMap.values()) {
    p.cities.sort((a, b) => a.name.localeCompare(b.name));
  }

  const provinces = [...provinceMap.values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  return { provinces, cities };
}

const catalog = buildCatalog();

export const PAKISTAN_PROVINCES: PakistanProvince[] = catalog.provinces;
export const PAKISTAN_CITIES: PakistanCity[] = catalog.cities;

export function getProvince(id: string | null | undefined) {
  if (!id) return undefined;
  return PAKISTAN_PROVINCES.find((p) => p.id === id);
}

export function getCitiesByProvince(provinceId: string | null | undefined) {
  if (!provinceId) return [];
  return getProvince(provinceId)?.cities ?? [];
}

export function getCity(id: string | null | undefined): PakistanCity | undefined {
  if (!id) return undefined;
  return PAKISTAN_CITIES.find((c) => c.id === id);
}

export function getCityArea(
  cityId: string,
  areaId: string,
): CityArea | undefined {
  return getCity(cityId)?.areas.find((a) => a.id === areaId);
}

export function findAreaInCity(
  cityId: string,
  name: string,
): CityArea | undefined {
  const q = name.trim().toLowerCase();
  const city = getCity(cityId);
  if (!city || !q) return undefined;
  return city.areas.find(
    (a) =>
      a.name.toLowerCase() === q ||
      a.aliases.some((al) => al.toLowerCase() === q),
  );
}

export function searchCities(query: string, provinceId?: string | null, limit = 40) {
  const pool = provinceId
    ? getCitiesByProvince(provinceId)
    : PAKISTAN_CITIES;
  const q = query.trim().toLowerCase();
  if (!q) return pool.slice(0, limit);
  return pool
    .filter((c) => c.name.toLowerCase().includes(q))
    .slice(0, limit);
}

export function searchCityAreas(
  cityId: string,
  query: string,
  limit = 24,
): CityArea[] {
  const city = getCity(cityId);
  if (!city) return [];
  const known = city.areas.filter((area) => area.precise);
  const q = query.trim().toLowerCase();
  if (!q) return known.slice(0, limit);
  return known
    .map((area) => {
      const name = area.name.toLowerCase();
      let score = 0;
      if (name === q) score = 100;
      else if (name.startsWith(q)) score = 80;
      else if (name.includes(q)) score = 60;
      else if (area.aliases.some((al) => al.toLowerCase().includes(q))) score = 50;
      return { area, score };
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score || x.area.name.localeCompare(y.area.name))
    .slice(0, limit)
    .map((x) => x.area);
}

export function formatAreaAddress(
  city: PakistanCity,
  area: CityArea,
): string {
  return `${area.name}, ${city.name}, ${city.province}, Pakistan`;
}

/** One searchable place hit for typeahead (city or named area). */
export type PakistanPlaceHit = {
  id: string;
  kind: "area" | "city";
  cityId: CityId;
  areaId?: string;
  /** Primary line — area or city name. */
  label: string;
  /** Secondary line — city · province. */
  subtitle: string;
  /** Full address for pins / matching. */
  fullAddress: string;
  lat: number;
  lng: number;
  score: number;
};

/**
 * Nationwide Pakistan catalog search — areas + cities.
 * Returns full address details for dropdown pickers (routes / discovery).
 */
export function searchPakistanPlaces(
  query: string,
  limit = 28,
  opts?: { cityId?: CityId | null },
): PakistanPlaceHit[] {
  const q = query.trim().toLowerCase();
  const hits: PakistanPlaceHit[] = [];
  const focusCityId = opts?.cityId || null;

  // Empty query: suggest focus-city areas, else major city centers only.
  if (!q && !focusCityId) {
    return PAKISTAN_CITIES.filter((city) => city.centerIsKnown)
      .slice(0, Math.min(limit, 20))
      .map((city) => ({
      id: `city:${city.id}`,
      kind: "city" as const,
      cityId: city.id,
      label: city.name,
      subtitle: `${city.province} · City center`,
      fullAddress: `${city.name}, ${city.province}, Pakistan`,
      lat: city.center.lat,
      lng: city.center.lng,
      score: 40,
    }));
  }

  const cities = focusCityId
    ? PAKISTAN_CITIES.filter((c) => c.id === focusCityId)
    : PAKISTAN_CITIES;

  for (const city of cities) {
    const cityName = city.name.toLowerCase();
    const provinceName = city.province.toLowerCase();

    if (
      city.centerIsKnown &&
      (!q || cityName.includes(q) || provinceName.includes(q))
    ) {
      let cityScore = 0;
      if (!q) cityScore = 20;
      else if (cityName === q) cityScore = 95;
      else if (cityName.startsWith(q)) cityScore = 85;
      else if (cityName.includes(q)) cityScore = 70;
      else if (provinceName.includes(q)) cityScore = 35;
      if (cityScore > 0) {
        hits.push({
          id: `city:${city.id}`,
          kind: "city",
          cityId: city.id,
          label: city.name,
          subtitle: `${city.province} · City center`,
          fullAddress: `${city.name}, ${city.province}, Pakistan`,
          lat: city.center.lat,
          lng: city.center.lng,
          score: cityScore,
        });
      }
    }

    for (const area of city.areas) {
      if (!area.precise) continue;
      const name = area.name.toLowerCase();
      let score = 0;
      if (!q) {
        score = area.precise ? 25 : 15;
      } else if (name === q) score = 100;
      else if (name.startsWith(q)) score = 88;
      else if (name.includes(q)) score = 72;
      else if (area.aliases.some((al) => al.toLowerCase().includes(q))) score = 58;
      else if (`${name} ${cityName}`.includes(q)) score = 55;
      else if (cityName.includes(q) && name.length > 0) score = 28;
      if (score <= 0) continue;

      if (focusCityId && city.id === focusCityId) score += 8;
      if (area.precise) score += 2;

      hits.push({
        id: `area:${city.id}:${area.id}`,
        kind: "area",
        cityId: city.id,
        areaId: area.id,
        label: area.name,
        subtitle: `${city.name} · ${city.province}`,
        fullAddress: formatAreaAddress(city, area),
        lat: area.lat,
        lng: area.lng,
        score,
      });
    }
  }

  hits.sort(
    (a, b) =>
      b.score - a.score ||
      a.label.localeCompare(b.label) ||
      a.subtitle.localeCompare(b.subtitle),
  );

  const seen = new Set<string>();
  const out: PakistanPlaceHit[] = [];
  for (const hit of hits) {
    const key = `${hit.lat.toFixed(4)}:${hit.lng.toFixed(4)}:${hit.label.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(hit);
    if (out.length >= limit) break;
  }
  return out;
}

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

/**
 * Real places for the hex grid: known city centres and landmark areas.
 * Guessed province pins are left out so a hex is not drawn in the wrong spot.
 */
export function anchoredPlaces(): Array<{ lat: number; lng: number }> {
  const points: Array<{ lat: number; lng: number }> = [];
  for (const city of PAKISTAN_CITIES) {
    if (city.centerIsKnown) points.push(city.center);
    for (const area of city.areas) {
      if (!area.precise) continue;
      points.push({ lat: area.lat, lng: area.lng });
    }
  }
  return points;
}

export type CityMapArea = {
  id: string;
  name: string;
  lat: number;
  lng: number;
};

export type CityMapFrame = {
  cityId: string;
  name: string;
  /** [lat, lng] */
  center: [number, number];
  /** South-west and north-east, each [lat, lng]. */
  bounds: [[number, number], [number, number]];
  /** Real area pins for this city. Guessed pins are omitted when real ones exist. */
  areas: CityMapArea[];
};

const KARACHI_METRO: [[number, number], [number, number]] = [
  [24.75, 66.85],
  [25.12, 67.45],
];

/**
 * Camera box for one city. The map opens on this frame so every area of that
 * city is in view, and panning stays inside it.
 */
export function cityMapFrame(cityId?: string | null): CityMapFrame {
  const city = getCity(cityId) ?? getCity("karachi");
  if (!city) {
    return {
      cityId: "karachi",
      name: "Karachi",
      center: [24.8607, 67.0011],
      bounds: KARACHI_METRO,
      areas: [],
    };
  }

  const located = city.areas.filter((area) => area.precise);
  let minLat = city.center.lat;
  let maxLat = city.center.lat;
  let minLng = city.center.lng;
  let maxLng = city.center.lng;
  for (const area of located) {
    minLat = Math.min(minLat, area.lat);
    maxLat = Math.max(maxLat, area.lat);
    minLng = Math.min(minLng, area.lng);
    maxLng = Math.max(maxLng, area.lng);
  }
  if (city.id === "karachi") {
    minLat = Math.min(minLat, KARACHI_METRO[0][0]);
    minLng = Math.min(minLng, KARACHI_METRO[0][1]);
    maxLat = Math.max(maxLat, KARACHI_METRO[1][0]);
    maxLng = Math.max(maxLng, KARACHI_METRO[1][1]);
  }

  const latSpan = Math.max(0.18, maxLat - minLat);
  const lngSpan = Math.max(0.18, maxLng - minLng);
  const midLat = (minLat + maxLat) / 2;
  const midLng = (minLng + maxLng) / 2;
  minLat = midLat - latSpan / 2;
  maxLat = midLat + latSpan / 2;
  minLng = midLng - lngSpan / 2;
  maxLng = midLng + lngSpan / 2;
  const latPad = latSpan * 0.08;
  const lngPad = lngSpan * 0.08;

  return {
    cityId: city.id,
    name: city.name,
    center: [city.center.lat, city.center.lng],
    bounds: [
      [minLat - latPad, minLng - lngPad],
      [maxLat + latPad, maxLng + lngPad],
    ],
    areas: located.map((area) => ({
      id: area.id,
      name: area.name,
      lat: area.lat,
      lng: area.lng,
    })),
  };
}

/** Nearest city center for GPS coords (no Google Geocoding needed). */
export function nearestCity(
  lat: number,
  lng: number,
  maxKm = 80,
): PakistanCity | undefined {
  let best: PakistanCity | undefined;
  let bestKm = Infinity;
  for (const city of PAKISTAN_CITIES) {
    const km = haversineKm({ lat, lng }, city.center);
    if (km < bestKm) {
      bestKm = km;
      best = city;
    }
  }
  if (!best || bestKm > maxKm) return undefined;
  return best;
}
