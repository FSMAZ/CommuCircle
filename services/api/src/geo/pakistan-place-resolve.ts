import locations from "./pakistan-locations.json";
import { LEGACY_CITIES } from "./pakistan-geo-legacy";

type RawLocation = {
  province: string;
  city: string;
  area?: string[];
};

export type ResolvedPlace = {
  address: string;
  lat: number;
  lng: number;
  cityName: string;
  areaName: string;
};

function normalize(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[–—−]/g, "-")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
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

const PROVINCE_CENTERS: Record<string, { lat: number; lng: number }> = {
  Sindh: { lat: 25.8943, lng: 68.5247 },
  Punjab: { lat: 31.1704, lng: 72.7097 },
  "Khyber Pakhtunkhwa": { lat: 34.9526, lng: 72.3311 },
  Balochistan: { lat: 28.4907, lng: 65.0958 },
  "Islamabad Capital Territory": { lat: 33.6844, lng: 73.0479 },
  "Gilgit-Baltistan": { lat: 35.8026, lng: 74.9832 },
  "Azad Jammu and Kashmir": { lat: 33.9259, lng: 73.781 },
};

type AreaEntry = {
  name: string;
  lat: number;
  lng: number;
  aliases: string[];
  known: boolean;
};

type CityEntry = {
  name: string;
  province: string;
  center: { lat: number; lng: number };
  areas: AreaEntry[];
};

function buildIndex(): CityEntry[] {
  const legacyByName = new Map(
    LEGACY_CITIES.map((c) => [normalize(c.name), c] as const),
  );
  const cityMap = new Map<string, CityEntry>();

  for (const row of locations as RawLocation[]) {
    const cityName = row.city.trim();
    const province = row.province.trim();
    const key = normalize(cityName);
    let city = cityMap.get(key);
    if (!city) {
      const legacy = legacyByName.get(key);
      const provinceCenter =
        PROVINCE_CENTERS[province] ?? { lat: 30.4, lng: 69.3 };
      const jitter = hashOffset(slugify(cityName));
      city = {
        name: cityName,
        province,
        center: legacy?.center ?? {
          lat: provinceCenter.lat + jitter.lat,
          lng: provinceCenter.lng + jitter.lng,
        },
        areas: [],
      };
      cityMap.set(key, city);
    }

    const areaNames = (row.area?.length ? row.area : [cityName]).map((x) =>
      x.trim(),
    );
    const seen = new Set(city.areas.map((a) => normalize(a.name)));
    for (const areaName of areaNames) {
      if (!areaName || seen.has(normalize(areaName))) continue;
      seen.add(normalize(areaName));
      const legacy = legacyByName.get(key);
      const legacyArea = legacy?.areas.find((a) => {
        const n = normalize(a.name);
        const q = normalize(areaName);
        return n === q || (a.aliases ?? []).some((al) => normalize(al) === q);
      });
      if (!legacyArea) continue;
      city.areas.push({
        name: legacyArea.name,
        lat: legacyArea.lat,
        lng: legacyArea.lng,
        aliases: legacyArea.aliases ?? [],
        known: true,
      });
    }
  }

  // Merge leftover legacy landmarks.
  for (const legacy of LEGACY_CITIES) {
    const key = normalize(legacy.name);
    let city = cityMap.get(key);
    if (!city) {
      city = {
        name: legacy.name,
        province: "",
        center: legacy.center,
        areas: [],
      };
      cityMap.set(key, city);
    }
    const seen = new Set(city.areas.map((a) => normalize(a.name)));
    for (const la of legacy.areas) {
      if (seen.has(normalize(la.name))) continue;
      city.areas.push({
        name: la.name,
        lat: la.lat,
        lng: la.lng,
        aliases: la.aliases ?? [],
        known: true,
      });
    }
  }

  return [...cityMap.values()];
}

const CITIES = buildIndex();

function scoreArea(query: string, area: AreaEntry) {
  const q = normalize(query);
  const name = normalize(area.name);
  if (!q || !name) return 0;
  if (name === q) return 100;
  if (area.aliases.some((al) => normalize(al) === q)) return 95;
  if (q.length >= 3 && name.startsWith(q)) return 80;
  return 0;
}

/**
 * Resolve free-text place ("Gulshan", "DHA, Karachi") to lat/lng via local catalog.
 * No Google Geocoding / billing required.
 */
export function resolvePakistanPlace(
  query: string | null | undefined,
  preferredCity?: string | null,
): ResolvedPlace | null {
  const raw = (query ?? "").trim();
  if (!raw) return null;

  const parts = raw.split(",").map((p) => p.trim()).filter(Boolean);
  const areaQuery = parts[0] ?? raw;
  const cityHint =
    preferredCity?.trim() ||
    (parts.length > 1 ? parts[parts.length - 1] : "") ||
    "";

  let cityPool = CITIES;
  if (cityHint) {
    const n = normalize(cityHint);
    const filtered = CITIES.filter(
      (c) =>
        normalize(c.name) === n ||
        normalize(c.name).includes(n) ||
        n.includes(normalize(c.name)),
    );
    if (filtered.length) cityPool = filtered;
  }

  let best: {
    city: CityEntry;
    area: AreaEntry;
    score: number;
  } | null = null;

  for (const city of cityPool) {
    for (const area of city.areas) {
      const score = scoreArea(areaQuery, area);
      if (score <= 0) continue;
      if (!best || score > best.score) {
        best = { city, area, score };
      }
    }
  }

  if (best && best.score >= 40) {
    return {
      address: `${best.area.name}, ${best.city.name}`,
      lat: best.area.lat,
      lng: best.area.lng,
      cityName: best.city.name,
      areaName: best.area.name,
    };
  }

  if (cityHint && normalize(areaQuery) === normalize(cityHint)) {
    const legacy = LEGACY_CITIES.find((c) => normalize(c.name) === normalize(cityHint));
    if (legacy) {
      return {
        address: legacy.name,
        lat: legacy.center.lat,
        lng: legacy.center.lng,
        cityName: legacy.name,
        areaName: legacy.name,
      };
    }
  }

  return null;
}

type LegacyAreaEntry = {
  name: string;
  lat: number;
  lng: number;
  aliases: string[];
  cityName: string;
};

function legacyAreaIndex(): LegacyAreaEntry[] {
  const rows: LegacyAreaEntry[] = [];
  for (const city of LEGACY_CITIES) {
    for (const area of city.areas) {
      rows.push({
        name: area.name,
        lat: area.lat,
        lng: area.lng,
        aliases: area.aliases ?? [],
        cityName: city.name,
      });
    }
  }
  return rows;
}

const LEGACY_AREAS = legacyAreaIndex();

function scoreLegacyArea(query: string, area: LegacyAreaEntry) {
  const q = normalize(query);
  const name = normalize(area.name);
  if (!q || !name) return 0;
  if (name === q) return 100;
  if (area.aliases.some((al) => normalize(al) === q)) return 95;
  if (q.length >= 3 && name.startsWith(q)) return 80;
  return 0;
}

/**
 * Resolve text to coordinates only when a known legacy landmark matches.
 * Never uses hash-jittered catalog coords or city-center fallbacks.
 */
export function resolveReliablePakistanPlace(
  query: string | null | undefined,
  preferredCity?: string | null,
): ResolvedPlace | null {
  const raw = (query ?? "").trim();
  if (!raw) return null;

  const parts = raw.split(",").map((p) => p.trim()).filter(Boolean);
  const areaQuery = parts[0] ?? raw;
  const cityHint =
    preferredCity?.trim() ||
    (parts.length > 1 ? parts[parts.length - 1] : "") ||
    "";

  let pool = LEGACY_AREAS;
  if (cityHint) {
    const n = normalize(cityHint);
    const filtered = pool.filter(
      (area) =>
        normalize(area.cityName) === n ||
        normalize(area.cityName).includes(n) ||
        n.includes(normalize(area.cityName)),
    );
    if (filtered.length) pool = filtered;
  }

  let best: { area: LegacyAreaEntry; score: number } | null = null;
  for (const area of pool) {
    const score = scoreLegacyArea(areaQuery, area);
    if (score <= 0) continue;
    if (!best || score > best.score) {
      best = { area, score };
    }
  }

  if (best && best.score >= 40) {
    return {
      address: `${best.area.name}, ${best.area.cityName}`,
      lat: best.area.lat,
      lng: best.area.lng,
      cityName: best.area.cityName,
      areaName: best.area.name,
    };
  }

  return null;
}
