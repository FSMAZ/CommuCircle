#!/usr/bin/env node
/**
 * Builds the reviewed Karachi place catalogue CSV from public, licensed data.
 *
 * Provenance model (see Docs/COMMUCIRCLE_PREDEFINED_LOCATIONS_DESIGN.md §4–5):
 *  1. Candidates come from OpenStreetMap (Overpass API, ODbL-1.0): named
 *     features in Karachi, in the catalogue categories, that link to a
 *     Wikidata item (`wikidata=Q…`).
 *  2. Each candidate is cross-checked against Wikidata (CC0): the item must
 *     exist, have a coordinate (P625), and that coordinate must agree with
 *     the OSM position within a category tolerance.
 *  3. Agreeing rows become `desk_verified` + active. Everything else goes to
 *     the rejected file for human review and is NEVER seeded.
 *
 * Nothing here invents a name, alias, address or coordinate: every value is
 * copied from OSM or Wikidata and the row records both identifiers.
 *
 * Usage (network access required; run rarely — public services):
 *   node prisma/data/build-karachi-places.mjs
 * Outputs (next to this file):
 *   karachi-places.csv           → seeded (active, desk_verified rows only)
 *   karachi-places.rejected.csv  → review queue, not seeded
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
// Generic client name (no personal/project identifiers sent to third parties).
const USER_AGENT = "osm-wikidata-place-crosscheck/1.0";
/** Public Overpass instances (same OSM data); tried in turn with backoff. */
const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

/** Per-query cache (outside the repo) so an interrupted run resumes. */
const CACHE_DIR = join(tmpdir(), "karachi-places-overpass-cache");
const WIKIDATA_API = "https://www.wikidata.org/w/api.php";
const VERIFIED_AT = new Date().toISOString().slice(0, 10);

/** Karachi urban bounding box (south, west, north, east). */
const BBOX = "24.74,66.80,25.10,67.40";

/**
 * Category → Overpass selectors + agreement tolerance (metres) between the
 * OSM position and the Wikidata coordinate. Tolerances reflect feature size
 * (an airport or suburb "centre" legitimately differs by more than a mall's).
 */
const CATEGORIES = [
  { category: "university", tolerance: 1000, selectors: ['["amenity"="university"]'] },
  { category: "college_school", tolerance: 500, selectors: ['["amenity"="college"]'] },
  { category: "hospital", tolerance: 500, selectors: ['["amenity"="hospital"]', '["amenity"="clinic"]'] },
  { category: "shopping_mall", tolerance: 300, selectors: ['["shop"="mall"]'] },
  { category: "airport", tolerance: 3000, selectors: ['["aeroway"="aerodrome"]["iata"]'] },
  { category: "railway_station", tolerance: 500, selectors: ['["railway"="station"]'] },
  { category: "bus_terminal", tolerance: 500, selectors: ['["amenity"="bus_station"]'] },
  { category: "business_district", tolerance: 1500, selectors: ['["landuse"="commercial"]'] },
  {
    category: "residential_area",
    tolerance: 2500,
    selectors: ['["place"="suburb"]', '["place"="neighbourhood"]', '["place"="quarter"]'],
  },
  {
    category: "landmark",
    tolerance: 600,
    selectors: [
      '["tourism"="attraction"]',
      '["tourism"="museum"]',
      '["historic"]',
      '["leisure"="park"]',
      '["leisure"="stadium"]',
    ],
  },
];

/** Exclusions: not appropriate community pickup/drop-off places. */
function excludedReason(tags) {
  if (tags.military || tags.landuse === "military") return "military";
  if (/air ?base|cantonment board office/i.test(tags["name:en"] ?? tags.name ?? "")) {
    if (/air ?base/i.test(tags["name:en"] ?? tags.name ?? "")) return "military air base";
  }
  if (tags.disused === "yes" || tags.abandoned === "yes") return "disused/abandoned";
  if (Object.keys(tags).some((k) => /^(disused|abandoned|razed|demolished):/.test(k))) {
    return "disused/abandoned lifecycle tag";
  }
  if (tags.access === "private" || tags.access === "no") return "private access";
  return null;
}

const LATIN = /^[\p{Script=Latin}\p{N}\p{P}\p{Zs}&+'’.-]+$/u;

function haversineMeters(a, b) {
  const R = 6_371_000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function slugify(value) {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

function splitList(value) {
  return (value ?? "")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
}

async function overpass(selectors) {
  const parts = selectors.map((sel) => `nwr${sel}["wikidata"]["name"](${BBOX});`).join("");
  const query = `[out:json][timeout:120];(${parts});out center tags;`;
  mkdirSync(CACHE_DIR, { recursive: true });
  const cacheFile = join(CACHE_DIR, `${createHash("sha1").update(query).digest("hex")}.json`);
  if (existsSync(cacheFile)) return JSON.parse(readFileSync(cacheFile, "utf8"));
  // Exponential backoff, as the Overpass servers request when busy.
  let wait = 5000;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const endpoint = OVERPASS_ENDPOINTS[attempt % OVERPASS_ENDPOINTS.length];
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "User-Agent": USER_AGENT, "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(90_000),
      });
      if (res.ok) {
        const elements = (await res.json()).elements;
        writeFileSync(cacheFile, JSON.stringify(elements));
        return elements;
      }
      console.warn(`Overpass ${res.status} from ${endpoint}; retrying in ${wait / 1000}s`);
    } catch (error) {
      console.warn(`Overpass error from ${endpoint}: ${error.message}; retrying in ${wait / 1000}s`);
    }
    await new Promise((r) => setTimeout(r, wait));
    wait = Math.min(wait * 2, 120_000);
  }
  throw new Error("Overpass unavailable after retries");
}

async function wikidataEntities(ids) {
  const out = new Map();
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    const url = new URL(WIKIDATA_API);
    url.search = new URLSearchParams({
      action: "wbgetentities",
      ids: batch.join("|"),
      props: "claims|labels|aliases",
      languages: "en|ur",
      format: "json",
    }).toString();
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (!res.ok) throw new Error(`Wikidata ${res.status}`);
    const json = await res.json();
    for (const [id, entity] of Object.entries(json.entities ?? {})) out.set(id, entity);
    await new Promise((r) => setTimeout(r, 300)); // be polite
  }
  return out;
}

function wikidataCoordinate(entity) {
  const claim = entity?.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
  if (!claim || typeof claim.latitude !== "number") return null;
  return { lat: claim.latitude, lng: claim.longitude };
}

function csvCell(value) {
  const s = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(columns, rows) {
  return [columns.join(","), ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(","))].join("\n") + "\n";
}

async function main() {
  const candidates = [];
  const notFetched = [];
  for (const def of CATEGORIES) {
    let elements;
    try {
      elements = await overpass(def.selectors);
    } catch (error) {
      // Public Overpass overloaded: skip this category (nothing is guessed);
      // a rerun resumes from the cache and fills it in.
      notFetched.push(def.category);
      console.warn(`${def.category}: NOT FETCHED (${error.message}) — rerun later`);
      continue;
    }
    for (const el of elements) candidates.push({ def, el });
    console.log(`${def.category}: ${elements.length} OSM candidates`);
    await new Promise((r) => setTimeout(r, 1500)); // be polite to Overpass
  }

  const qids = [...new Set(candidates.map((c) => c.el.tags.wikidata).filter((q) => /^Q\d+$/.test(q)))];
  const entities = await wikidataEntities(qids);

  const accepted = new Map(); // wikidata id → best row
  const rejected = [];

  for (const { def, el } of candidates) {
    const tags = el.tags;
    const osmId = `${el.type}/${el.id}`;
    const osmPos = el.center
      ? { lat: el.center.lat, lng: el.center.lon }
      : { lat: el.lat, lng: el.lon };
    const qid = tags.wikidata;
    const entity = entities.get(qid);
    const wd = wikidataCoordinate(entity);
    const enLabel = entity?.labels?.en?.value ?? null;
    const urLabel = entity?.labels?.ur?.value ?? null;

    const osmName = [tags["name:en"], tags.name].find((n) => n && LATIN.test(n.trim()));
    const usableLabel = enLabel && LATIN.test(enLabel.trim()) ? enLabel : null;
    // Prefer the Wikidata label (still sourced, never invented) when the OSM
    // name is a generic lower-case word (e.g. "museum") or a railway station
    // name that does not say "station" (e.g. "Airport" → ambiguous).
    const genericOsmName = osmName && osmName === osmName.toLowerCase();
    const ambiguousStation =
      def.category === "railway_station" && osmName && !/station/i.test(osmName);
    const englishName =
      usableLabel && (!osmName || genericOsmName || (ambiguousStation && /station/i.test(usableLabel)))
        ? usableLabel
        : osmName ?? usableLabel;

    const base = {
      osm_id: osmId,
      wikidata_id: qid,
      category: def.category,
      osm_name: tags.name ?? "",
      lat: osmPos.lat?.toFixed(6),
      lng: osmPos.lng?.toFixed(6),
    };

    const reason =
      excludedReason(tags) ??
      (!/^Q\d+$/.test(qid ?? "") ? "invalid wikidata tag" : null) ??
      (!entity || entity.missing !== undefined ? "wikidata item missing" : null) ??
      (!wd ? "no wikidata coordinate (P625)" : null) ??
      (!englishName ? "no Latin-script name in OSM or Wikidata" : null);
    if (reason) {
      rejected.push({ ...base, reason });
      continue;
    }

    const distance = Math.round(haversineMeters(osmPos, wd));
    if (distance > def.tolerance) {
      rejected.push({
        ...base,
        reason: `OSM/Wikidata disagree: ${distance} m > ${def.tolerance} m tolerance`,
        agreement_m: distance,
      });
      continue;
    }

    const aliases = new Set(
      [
        ...splitList(tags.alt_name),
        ...splitList(tags["alt_name:en"]),
        ...splitList(tags.short_name),
        ...splitList(tags["short_name:en"]),
        ...splitList(tags.old_name),
        ...(entity.aliases?.en ?? []).map((a) => a.value),
        enLabel,
      ]
        .filter((a) => a && LATIN.test(a.trim()))
        .map((a) => a.trim())
        .filter((a) => a.toLowerCase() !== englishName.trim().toLowerCase()),
    );

    const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
    const row = {
      ...base,
      name: englishName.trim(),
      name_ur: (tags["name:ur"] ?? urLabel ?? "").trim(),
      aliases: [...aliases].slice(0, 8).join("|"),
      city_id: "karachi",
      area: (tags["addr:suburb"] ?? tags["addr:district"] ?? "").trim(),
      address: street,
      verification: "desk_verified",
      is_active: "true",
      source: `osm:${osmId};wikidata:${qid}`,
      source_license: "ODbL-1.0 (OSM coordinates/names); CC0-1.0 (Wikidata cross-check)",
      wikidata_lat: wd.lat.toFixed(6),
      wikidata_lng: wd.lng.toFixed(6),
      agreement_m: distance,
      verified_at: VERIFIED_AT,
      notes: `Desk check: OSM position within ${distance} m of Wikidata P625 (tolerance ${def.tolerance} m). Not field-verified.`,
    };

    // One row per Wikidata item: keep the OSM object closest to Wikidata.
    const prev = accepted.get(qid);
    if (!prev || distance < Number(prev.agreement_m)) {
      if (prev) rejected.push({ ...prev, reason: `duplicate of ${qid}; closer OSM object kept` });
      accepted.set(qid, row);
    } else {
      rejected.push({ ...row, reason: `duplicate of ${qid}; closer OSM object kept` });
    }
  }

  // Stable, unique slugs.
  const rows = [...accepted.values()].sort(
    (a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name),
  );
  const used = new Set();
  for (const row of rows) {
    let slug = `khi-${slugify(row.name)}`;
    if (used.has(slug)) slug = `${slug}-${slugify(row.category)}`;
    if (used.has(slug)) slug = `${slug}-${row.osm_id.replace("/", "-")}`;
    used.add(slug);
    row.slug = slug;
  }

  const columns = [
    "slug", "name", "name_ur", "aliases", "category", "lat", "lng", "city_id", "area",
    "address", "verification", "is_active", "source", "source_license", "osm_id",
    "wikidata_id", "wikidata_lat", "wikidata_lng", "agreement_m", "verified_at", "notes",
  ];
  writeFileSync(join(HERE, "karachi-places.csv"), toCsv(columns, rows));
  writeFileSync(
    join(HERE, "karachi-places.rejected.csv"),
    toCsv(["category", "osm_name", "osm_id", "wikidata_id", "lat", "lng", "agreement_m", "reason"], rejected),
  );

  const byCat = rows.reduce((m, r) => ((m[r.category] = (m[r.category] ?? 0) + 1), m), {});
  console.log("accepted:", rows.length, byCat);
  console.log("rejected (review queue):", rejected.length);
  if (notFetched.length) console.log("categories not fetched (rerun to complete):", notFetched.join(", "));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
