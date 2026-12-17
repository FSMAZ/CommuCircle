/**
 * City-wide Karachi place catalogue for rider search (Korangi, Landhi, Defence,
 * Surjani, Orangi, PECHS, …). Photon/OSM-sourced coords only — never drawn as
 * map dots; riders see these in the search box, not as research overlays.
 */
import type { AreaPlaceResult } from "../malir-geo/malir-geo-search";
import catalog from "./karachi-city-pois.json";

export type KarachiCityPoi = {
  id: string;
  name: string;
  category: string;
  area: string;
  lat: number;
  lng: number;
  aliases?: string[];
  source?: string;
};

/** Landmarks riders type by name that Photon often misses or mis-labels. */
const CURATED_LANDMARKS: KarachiCityPoi[] = [
  {
    id: "khi:cr-prestige-trade-centre",
    name: "Prestige Trade Centre",
    category: "LANDMARK",
    area: "PECHS",
    lat: 24.883777,
    lng: 67.057611,
    aliases: [
      "Prestige Trade Center",
      "Prestige Trade",
      "Prestige Trade Centre PECHS",
      "Prestige Tower",
    ],
    source: "web",
  },
];

const POIS = [...CURATED_LANDMARKS, ...(catalog as KarachiCityPoi[])];

const CATEGORY_KIND: Record<string, AreaPlaceResult["kind"]> = {
  MOSQUE: "place",
  RESTAURANT: "place",
  BAKERY: "place",
  HOSPITAL_CLINIC: "place",
  PHARMACY: "place",
  SCHOOL: "place",
  MALL_MARKET: "place",
  SHOP: "place",
  CHOWK: "chowk",
  LANDMARK: "place",
};

const CATEGORY_LABEL: Record<string, string> = {
  MOSQUE: "Mosque",
  RESTAURANT: "Restaurant / Hotel",
  BAKERY: "Bakery",
  HOSPITAL_CLINIC: "Medical",
  PHARMACY: "Pharmacy",
  SCHOOL: "School",
  MALL_MARKET: "Market",
  SHOP: "Shop",
  CHOWK: "Crossing",
  LANDMARK: "Place",
};

function normalize(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[–—−]/g, "-")
    .replace(/\bcentres\b/g, "center")
    .replace(/\bcentre\b/g, "center")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isJunkName(name: string) {
  const n = name.trim();
  if (n.length < 3) return true;
  if (/^[23456789CFGHJMPQRVWX]{4,}\+/i.test(n.replace(/\s/g, ""))) return true;
  if (/^(restaurant|medical store|pharmacy|clinic|school|market)$/i.test(n)) {
    return true;
  }
  if (/\bcar clinic\b/i.test(n)) return true;
  return false;
}

/** Drop Photon mis-tags where the name clearly is not that category. */
function categoryFits(poi: KarachiCityPoi) {
  const n = poi.name.toLowerCase();
  if (poi.category === "MOSQUE") {
    if (/\b(pizza|restaurant|bank|school|hospital|clinic|pharmacy|bakery)\b/.test(n)) {
      return false;
    }
    if (!/\b(masjid|mosque|jamia|jami)\b/.test(n) && /town|phase|sector|dha\b/.test(n)) {
      return false;
    }
  }
  if (poi.category === "HOSPITAL_CLINIC" && /\bcar clinic\b/.test(n)) return false;
  if (poi.category === "PHARMACY" && /\b(town|grid station|aptech|institute)\b/.test(n)) {
    return false;
  }
  return true;
}

function scorePoi(query: string, poi: KarachiCityPoi): number {
  const q = normalize(query);
  if (q.length < 2) return 0;
  const name = normalize(poi.name);
  const area = normalize(poi.area);
  const aliases = (poi.aliases ?? []).map(normalize);
  const catWord = normalize(CATEGORY_LABEL[poi.category] ?? poi.category);
  const hay = [name, area, ...aliases, catWord].join(" ");

  if (name === q) return 100;
  if (aliases.includes(q)) return 96;
  if (name.startsWith(q)) return 90;
  if (aliases.some((a) => a.startsWith(q))) return 86;
  if (q.length >= 3 && name.includes(q)) return 78;
  if (q.length >= 3 && aliases.some((a) => a.includes(q))) return 74;

  // "masjid korangi" / "bakery pechs" / "aman tower"
  const tokens = q.split(" ").filter((t) => t.length >= 2);
  if (tokens.length >= 2) {
    const hit = tokens.every((t) => hay.includes(t));
    if (hit) return 70 + Math.min(tokens.length, 4);
  }

  // Single category word in an area: "mosque" + area context from other tokens already handled.
  if (tokens.length === 1 && (name.includes(tokens[0]!) || area.includes(tokens[0]!))) {
    return 55;
  }
  return 0;
}

export function searchKarachiCityPlaces(
  query: string,
  limit = 12,
): AreaPlaceResult[] {
  const scored: Array<{ score: number; poi: KarachiCityPoi }> = [];
  for (const poi of POIS) {
    if (isJunkName(poi.name) || !categoryFits(poi)) continue;
    if (!Number.isFinite(poi.lat) || !Number.isFinite(poi.lng)) continue;
    const score = scorePoi(query, poi);
    if (score <= 0) continue;
    scored.push({ score, poi });
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      a.poi.name.localeCompare(b.poi.name) ||
      a.poi.area.localeCompare(b.poi.area),
  );

  const seen = new Set<string>();
  const out: AreaPlaceResult[] = [];
  for (const { poi } of scored) {
    const key = `${normalize(poi.name)}|${poi.lat.toFixed(4)}|${poi.lng.toFixed(4)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const kindWord = CATEGORY_LABEL[poi.category] ?? "Place";
    out.push({
      id: `area:${poi.id}`,
      label: poi.name,
      lat: poi.lat,
      lng: poi.lng,
      city: "Karachi",
      area: `${kindWord} · ${poi.area}`,
      source: "area",
      kind: CATEGORY_KIND[poi.category] ?? "place",
      category: poi.category,
      approximate: false,
      unconfirmed: false,
      hint: null,
    });
    if (out.length >= limit) break;
  }
  return out;
}

export function karachiCityPlaceCount() {
  return POIS.length;
}

function haversineMeters(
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

/**
 * How close the pin must be before we name the pin as that place.
 * Wider than this and a house next door becomes "Mustufa Masjid".
 */
function pinLabelRadius(category: string, maxMeters: number): number {
  const byCategory: Record<string, number> = {
    // Keep mosque tight: a house in the same gali must not become the masjid.
    MOSQUE: 28,
    CHOWK: 40,
    LANDMARK: 40,
    MALL_MARKET: 45,
    SCHOOL: 45,
    HOSPITAL_CLINIC: 45,
    RESTAURANT: 30,
    BAKERY: 30,
    SHOP: 25,
    PHARMACY: 25,
  };
  return Math.min(maxMeters, byCategory[category] ?? 30);
}

/**
 * Closest curated Karachi POI within maxMeters (mosque, bakery, hotel…).
 * Used to name a dropped pin when Nominatim only returns a sector.
 * Radius is capped per category so a house is never labelled as the mosque next door.
 */
export function nearestKarachiCityPlace(
  lat: number,
  lng: number,
  maxMeters = 45,
): { name: string; area: string; meters: number; category: string } | null {
  let best: { name: string; area: string; meters: number; category: string } | null =
    null;
  for (const poi of POIS) {
    if (isJunkName(poi.name) || !categoryFits(poi)) continue;
    if (!Number.isFinite(poi.lat) || !Number.isFinite(poi.lng)) continue;
    const meters = haversineMeters(lat, lng, poi.lat, poi.lng);
    if (meters > pinLabelRadius(poi.category, maxMeters)) continue;
    if (!best || meters < best.meters) {
      best = {
        name: poi.name,
        area: poi.area,
        meters,
        category: poi.category,
      };
    }
  }
  return best;
}
