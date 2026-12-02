/**
 * Pure helpers shared by the places API, the seed and tests.
 * No Nest/Prisma imports so they are trivially unit-testable.
 */

export const PLACE_CATEGORIES = [
  "university",
  "college_school",
  "hospital",
  "shopping_mall",
  "business_district",
  "residential_area",
  "airport",
  "railway_station",
  "bus_terminal",
  "landmark",
  "other",
] as const;
export type PlaceCategoryValue = (typeof PLACE_CATEGORIES)[number];

export const PLACE_VERIFICATIONS = [
  "candidate",
  "desk_verified",
  "field_verified",
  "rejected",
] as const;
export type PlaceVerificationValue = (typeof PLACE_VERIFICATIONS)[number];

/** Only these are ever shown to members. */
export const MEMBER_VISIBLE_VERIFICATIONS: PlaceVerificationValue[] = [
  "desk_verified",
  "field_verified",
];

/** Spelling variants common in Karachi place names → one canonical token. */
const SYNONYMS: Array<[RegExp, string]> = [
  [/\b(chowrangi|chorangi|chowrangee|chaurangi|chowrungi)\b/g, "chowrangi"],
  [/\b(chowk|chauk)\b/g, "chowk"],
  [/\b(univ|uni)\b/g, "university"],
  [/\b(hosp)\b/g, "hospital"],
  [/\b(stn)\b/g, "station"],
  [/\b(intl|int'l)\b/g, "international"],
];

/**
 * Lower-case, strip accents and punctuation, unify spellings.
 * Keeps any script's letters/digits (Urdu queries still work).
 * Output never contains LIKE wildcards (%, _) or the "|" segment delimiter.
 */
export function normalizePlaceText(value: string): string {
  let s = value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  for (const [re, to] of SYNONYMS) s = s.replace(re, to);
  return s;
}

/**
 * Searchable text with segment delimiters: "| name | alias | … |".
 * Segment-aware LIKE patterns give exact / prefix / word matches; the whole
 * string is trigram-indexed for fuzzy matches.
 */
export function buildSearchText(input: {
  name: string;
  nameUr?: string | null;
  aliases?: string[];
  searchKeywords?: string[];
  area?: string | null;
}): string {
  const parts = [
    input.name,
    ...(input.aliases ?? []),
    ...(input.searchKeywords ?? []),
    input.area ?? "",
    input.nameUr ?? "",
  ]
    .map(normalizePlaceText)
    .filter(Boolean);
  const unique = [...new Set(parts)];
  return `| ${unique.join(" | ")} |`;
}

export function isValidLatLng(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0) // "null island" is always a data error
  );
}

/** Generous city envelopes used to reject wildly misplaced seed rows. */
export const CITY_BOUNDS: Record<
  string,
  { south: number; west: number; north: number; east: number }
> = {
  // Karachi Division incl. Malir/Bin Qasim/Gadap (slightly padded).
  karachi: { south: 24.7, west: 66.6, north: 25.3, east: 67.6 },
  // Lahore metro (padded).
  lahore: { south: 31.25, west: 74.15, north: 31.7, east: 74.55 },
  // Islamabad + Rawalpindi twin-city envelope.
  islamabad: { south: 33.45, west: 72.85, north: 33.8, east: 73.3 },
  rawalpindi: { south: 33.45, west: 72.85, north: 33.8, east: 73.3 },
};

/** Photon bbox: minLon,minLat,maxLon,maxLat */
export function cityPhotonBbox(cityId: string): string | null {
  const b = CITY_BOUNDS[cityId];
  if (!b) return null;
  return `${b.west},${b.south},${b.east},${b.north}`;
}

/** Nominatim viewbox: west,north,east,south */
export function cityNominatimViewbox(cityId: string): string | null {
  const b = CITY_BOUNDS[cityId];
  if (!b) return null;
  return `${b.west},${b.north},${b.east},${b.south}`;
}

export function isWithinCity(cityId: string, lat: number, lng: number): boolean {
  const b = CITY_BOUNDS[cityId];
  if (!b) return false;
  return lat >= b.south && lat <= b.north && lng >= b.west && lng <= b.east;
}

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// ── CSV ────────────────────────────────────────────────────────────────

/** Minimal RFC 4180 parser (quoted fields, "" escapes, CRLF/LF). */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const src = text.replace(/^﻿/, "");

  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') inQuotes = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i += 1;
      row.push(field);
      field = "";
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    if (row.some((c) => c !== "")) rows.push(row);
  }
  if (inQuotes) throw new Error("CSV: unterminated quoted field");

  const [header, ...data] = rows;
  if (!header) return [];
  return data.map((cells, idx) => {
    if (cells.length !== header.length) {
      throw new Error(
        `CSV row ${idx + 2}: expected ${header.length} columns, got ${cells.length}`,
      );
    }
    return Object.fromEntries(header.map((h, i) => [h.trim(), cells[i] ?? ""]));
  });
}

// ── Seed record validation ─────────────────────────────────────────────

export type PlaceSeedRecord = {
  slug: string;
  name: string;
  nameUr: string | null;
  aliases: string[];
  category: PlaceCategoryValue;
  lat: number;
  lng: number;
  cityId: string;
  area: string | null;
  address: string | null;
  verification: PlaceVerificationValue;
  isActive: boolean;
  source: string;
  sourceLicense: string;
  osmId: string | null;
  wikidataId: string | null;
  verifiedAt: Date | null;
  verificationNote: string | null;
};

const blank = (v: string | undefined) => (v ?? "").trim();
const orNull = (v: string | undefined) => blank(v) || null;

/** Validate one CSV row. Returns the record or a list of problems. */
export function validateSeedRow(
  row: Record<string, string>,
): { ok: true; record: PlaceSeedRecord } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const slug = blank(row.slug);
  const name = blank(row.name);
  const category = blank(row.category) as PlaceCategoryValue;
  const verification = blank(row.verification) as PlaceVerificationValue;
  const cityId = blank(row.city_id);
  const lat = Number(blank(row.lat));
  const lng = Number(blank(row.lng));
  const source = blank(row.source);
  const sourceLicense = blank(row.source_license);
  const isActiveRaw = blank(row.is_active).toLowerCase();

  if (!SLUG_PATTERN.test(slug)) errors.push(`invalid slug "${slug}"`);
  if (name.length < 2 || name.length > 160) errors.push("name must be 2–160 chars");
  if (!PLACE_CATEGORIES.includes(category)) errors.push(`unknown category "${category}"`);
  if (!PLACE_VERIFICATIONS.includes(verification)) {
    errors.push(`unknown verification "${verification}"`);
  }
  if (!blank(row.lat) || !blank(row.lng) || !isValidLatLng(lat, lng)) {
    errors.push(`invalid coordinates "${row.lat}, ${row.lng}"`);
  } else if (!isWithinCity(cityId, lat, lng)) {
    errors.push(`coordinates ${lat}, ${lng} outside ${cityId || "unknown city"} bounds`);
  }
  if (!source) errors.push("source (provenance) is required");
  if (!sourceLicense) errors.push("source_license is required");
  if (!["true", "false"].includes(isActiveRaw)) errors.push("is_active must be true/false");
  // An active row must be verified: unverified places are never seeded live.
  if (isActiveRaw === "true" && !MEMBER_VISIBLE_VERIFICATIONS.includes(verification)) {
    errors.push("active rows must be desk_verified or field_verified");
  }
  const verifiedAtRaw = blank(row.verified_at);
  const verifiedAt = verifiedAtRaw ? new Date(verifiedAtRaw) : null;
  if (verifiedAt && Number.isNaN(verifiedAt.getTime())) errors.push("invalid verified_at");
  if (MEMBER_VISIBLE_VERIFICATIONS.includes(verification) && !verifiedAt) {
    errors.push("verified rows need verified_at");
  }

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    record: {
      slug,
      name,
      nameUr: orNull(row.name_ur),
      aliases: blank(row.aliases)
        .split("|")
        .map((a) => a.trim())
        .filter(Boolean),
      category,
      lat,
      lng,
      cityId,
      area: orNull(row.area),
      address: orNull(row.address),
      verification,
      isActive: isActiveRaw === "true",
      source,
      sourceLicense,
      osmId: orNull(row.osm_id),
      wikidataId: orNull(row.wikidata_id),
      verifiedAt,
      verificationNote: orNull(row.notes),
    },
  };
}
