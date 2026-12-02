/**
 * Adapts Malir Cantt / Askari suggestions to the live place-search response
 * (`GET /v1/geo/places/search`, NormalizedPlaceSuggestion shape) so every
 * existing search box gets them without frontend changes. Pure functions.
 */
import type { NormalizedPlaceSuggestion } from "../geo/nominatim";
import type { Suggestion } from "./malir-geo-rules";

export type AreaPlaceResult = Omit<NormalizedPlaceSuggestion, "source"> & {
  source: "area";
  kind: Suggestion["kind"];
  category: string | null;
  approximate: boolean;
  unconfirmed: boolean;
  hint: string | null;
};

const KIND_SUFFIX: Partial<Record<Suggestion["kind"], string>> = {
  gate: "Check post",
  chowk: "Chowk",
  gali: "Gali",
  road: "Road",
  phase: "Area",
};

/**
 * The label is what a picked location is saved as, so trust markers are
 * written into it: "(approx.)" for gali locators, "(unconfirmed)" for gates.
 */
export function areaHitsToPlaceResults(hits: Suggestion[]): AreaPlaceResult[] {
  return hits.map((s) => {
    const [head, ...rest] = s.name.split(" · ");
    const base = head!;
    const label = s.approximate ? `${base} (approx.)` : s.unconfirmed ? `${base} (unconfirmed)` : base;
    const where = rest.length ? rest.join(", ") : s.kind === "phase" || s.kind === "area" ? undefined : s.context ?? undefined;
    const kindWord = s.kind === "place" && s.category
      ? s.category.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())
      : KIND_SUFFIX[s.kind];
    const area = [kindWord, where].filter(Boolean).join(" · ") || undefined;
    return {
      id: `area:${s.id}`,
      label,
      lat: s.lat,
      lng: s.lon,
      city: "Karachi",
      ...(area ? { area } : {}),
      source: "area" as const,
      kind: s.kind,
      category: s.category,
      approximate: s.approximate,
      unconfirmed: s.unconfirmed,
      hint: s.hint,
    };
  });
}

function metres(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6_371_000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function sameName(a: string, b: string) {
  const x = a.toLowerCase().replace(/\(.*?\)/g, "").trim();
  const y = b.toLowerCase().split(",")[0]!.trim();
  return x.length >= 3 && y.length >= 3 && (x.includes(y) || y.includes(x));
}

/** Area rows first, then provider rows that are not the same place (within 150 m and a matching name). */
export function mergeAreaAndProviderHits<T extends { label: string; lat: number; lng: number }>(
  area: AreaPlaceResult[],
  provider: T[],
  limit: number,
): Array<AreaPlaceResult | T> {
  const out: Array<AreaPlaceResult | T> = [...area];
  for (const p of provider) {
    if (out.length >= limit) break;
    if (area.some((a) => metres(a, p) <= 150 && sameName(a.label, p.label))) continue;
    out.push(p);
  }
  return out.slice(0, limit);
}
