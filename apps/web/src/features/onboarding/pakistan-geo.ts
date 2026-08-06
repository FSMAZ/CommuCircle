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
    if (name.includes(q) || q.includes(name)) return true;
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
  const q = query.trim().toLowerCase();
  if (!q) return city.areas.slice(0, limit);
  return city.areas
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
