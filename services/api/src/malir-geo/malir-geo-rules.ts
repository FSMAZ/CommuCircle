/**
 * Trust rules for the Malir Cantt / Askari dataset
 * (geo-data/malir-cantt-askari/docs/INTEGRATION.md, "Client rules").
 * Pure functions so they can be unit-tested without a database.
 */

export type ConfidenceLevel = "HIGH" | "MEDIUM" | "LOW" | "UNVERIFIED";

export const DATASET_ATTRIBUTION =
  "© OpenStreetMap contributors (ODbL) via Overture Maps Foundation";

export const APPROXIMATE_HINT = "Approximate name, not an official street name";
export const DESCRIPTIVE_HINT = "Descriptive label, not an official name";
export const UNCONFIRMED_GATE_HINT = "Unconfirmed location, not field-verified";
export const ROUTE_CAVEAT =
  "Estimate only: one-way rules and access restrictions are not in the source data.";

/** Generated IDs and placeholder names never reach riders. */
export function isGeneratedName(name: string | null | undefined): boolean {
  if (!name) return true;
  const n = name.trim();
  if (!n) return true;
  if (n.startsWith("[GENERATED]")) return true;
  // Generated chowk labels that name no real road carry no information.
  if (/\bunnamed\b/i.test(n)) return true;
  return false;
}

/** LOW and UNVERIFIED records are hidden from default suggestions. */
export function isTrustedForSuggestions(level: string | null | undefined): boolean {
  return level === "HIGH" || level === "MEDIUM";
}

/** Rider-facing name for a road segment: real name, else the approximate gali locator. */
export function roadDisplayName(seg: {
  name: string | null;
  name_is_generated: boolean | null;
  locator_label: string | null;
}): { name: string | null; approximate: boolean } {
  if (seg.name && !seg.name_is_generated && !isGeneratedName(seg.name)) {
    return { name: seg.name, approximate: false };
  }
  if (seg.locator_label && !isGeneratedName(seg.locator_label)) {
    return { name: seg.locator_label, approximate: true };
  }
  return { name: null, approximate: false };
}

/** Only checkposts that have coordinates may be offered as gates. */
export function isOfferableGate(gate: {
  entity_type: string;
  lat: number | null;
  lon: number | null;
  name: string | null;
}): boolean {
  return (
    gate.entity_type === "checkpost" &&
    gate.lat != null &&
    gate.lon != null &&
    Number.isFinite(gate.lat) &&
    Number.isFinite(gate.lon) &&
    !isGeneratedName(gate.name)
  );
}

export type SuggestionKind =
  | "area"
  | "phase"
  | "block"
  | "gate"
  | "road"
  | "chowk"
  | "gali"
  | "place";

export type RawSuggestion = {
  id: string;
  name: string;
  kind: string;
  confidence_level: string | null;
  lat: number | null;
  lon: number | null;
  score: number;
  context: string | null;
  name_is_generated?: boolean | null;
};

export type Suggestion = {
  id: string;
  name: string;
  kind: SuggestionKind;
  category: string | null;
  lat: number;
  lon: number;
  score: number;
  confidence: ConfidenceLevel;
  context: string | null;
  approximate: boolean;
  unconfirmed: boolean;
  hint: string | null;
};

function normaliseKind(kind: string): { kind: SuggestionKind; category: string | null } | null {
  if (kind.startsWith("place:")) return { kind: "place", category: kind.slice(6).toUpperCase() };
  switch (kind) {
    case "area":
    case "phase":
    case "block":
    case "gate":
    case "road":
    case "chowk":
    case "gali":
      return { kind, category: null };
    default:
      return null;
  }
}

/** Rider-facing priority: real places first, approximate galis last. */
export function suggestionKindRank(kind: SuggestionKind): number {
  switch (kind) {
    case "place":
      return 0;
    case "chowk":
      return 1;
    case "gate":
      return 2;
    case "phase":
      return 3;
    case "area":
      return 4;
    case "block":
      return 5;
    case "road":
      return 6;
    case "gali":
      return 7;
    default:
      return 8;
  }
}

/**
 * Applies every trust rule to raw autocomplete rows: drops generated names,
 * rows without coordinates, LOW/UNVERIFIED (unless asked), and duplicates
 * (same name at the same spot, e.g. MC-SA-01 vs ASK-P05 "Askari 5").
 * Gali locators are omitted unless the query clearly asks for a gali — the
 * index has hundreds of them and they drown out mosques, shops, and roads.
 */
export function filterSuggestions(
  rows: RawSuggestion[],
  opts: { includeLowConfidence?: boolean; limit: number; query?: string },
): Suggestion[] {
  const q = opts.query ?? "";
  // Show gali locators when the rider asks for a gali, or for a numbered Road 1–7
  // (CP6 side: Road 1–5 and their galis are how locals navigate).
  const wantGali = /\bgali\b/i.test(q) || /\broad\s*[1-7]\b/i.test(q);
  const out: Suggestion[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const k = normaliseKind(row.kind);
    if (!k) continue;
    if (k.kind === "gali" && !wantGali) continue;
    // Bad upstream merges (e.g. Larkana POIs pinned into Malir) stay out of suggestions.
    if (/\blarkana\b/i.test(row.name)) continue;
    if (isGeneratedName(row.name) && k.kind !== "chowk") continue;
    if (k.kind === "chowk" && /\bunnamed\b/i.test(row.name)) continue;
    if (row.lat == null || row.lon == null) continue;
    const confidence = (row.confidence_level ?? "UNVERIFIED") as ConfidenceLevel;
    if (!opts.includeLowConfidence && !isTrustedForSuggestions(confidence)) continue;

    const key = `${row.name.toLowerCase()}|${row.lat.toFixed(3)}|${row.lon.toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);

    // Locator labels carry their phase after " · ". Split it into `context`,
    // unless it is a residual or unverified sub-area, which is not a place name.
    let name = row.name;
    let context = row.context;
    const sep = name.indexOf(" · ");
    if (sep > 0) {
      const suffix = name.slice(sep + 3).trim();
      name = name.slice(0, sep).trim();
      if (suffix && !/NOT VERIFIED|unassigned/i.test(suffix)) context = suffix;
    }

    const approximate = k.kind === "gali";
    const unconfirmed = k.kind === "gate";
    const descriptive = k.kind === "chowk" && row.name_is_generated === true;
    // Soft boosts — text match still wins. Numbered roads get a nudge when the
    // query looks like "road 3" / "road no 5".
    const roadQueryBoost =
      k.kind === "road" && /\broad\b/i.test(q) ? 0.25 : 0;
    const kindBoost =
      k.kind === "place"
        ? 0.12
        : k.kind === "chowk"
          ? 0.08
          : k.kind === "gali"
            ? wantGali
              ? 0.05
              : -1.5
            : 0;
    const scoreBoost = kindBoost + roadQueryBoost;
    out.push({
      id: row.id,
      name,
      kind: k.kind,
      category: k.category,
      lat: row.lat,
      lon: row.lon,
      score: Math.round((row.score + scoreBoost) * 1000) / 1000,
      confidence,
      context,
      approximate,
      unconfirmed,
      hint: approximate
        ? APPROXIMATE_HINT
        : unconfirmed
          ? UNCONFIRMED_GATE_HINT
          : descriptive
            ? DESCRIPTIVE_HINT
            : null,
    });
  }
  out.sort(
    (a, b) =>
      b.score - a.score ||
      suggestionKindRank(a.kind) - suggestionKindRank(b.kind) ||
      a.name.localeCompare(b.name),
  );
  return out.slice(0, opts.limit);
}

/** Normalises user text: trims, collapses spaces, caps length. */
export function normaliseQuery(q: string | null | undefined): string {
  return (q ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
}

/**
 * Bounding box of the dataset (Malir Cantt + Askari phases). Measured extent is
 * 67.0394..67.2591 E, 24.8457..24.9761 N; this adds ~1 km of margin.
 */
export const DATASET_BBOX = { south: 24.836, west: 67.029, north: 24.986, east: 67.269 };

export function insideDatasetBbox(lat: number, lon: number): boolean {
  return (
    lat >= DATASET_BBOX.south &&
    lat <= DATASET_BBOX.north &&
    lon >= DATASET_BBOX.west &&
    lon <= DATASET_BBOX.east
  );
}
