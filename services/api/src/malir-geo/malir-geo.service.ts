import { Injectable, Logger, OnModuleDestroy, ServiceUnavailableException } from "@nestjs/common";
import { Pool } from "pg";

import { TtlCache } from "../geocoding/geocode-cache";
import { RoadGraph, toRouteEdges, type GraphEdge } from "./malir-geo-graph";
import {
  APPROXIMATE_HINT,
  DATASET_ATTRIBUTION,
  DESCRIPTIVE_HINT,
  ROUTE_CAVEAT,
  UNCONFIRMED_GATE_HINT,
  filterSuggestions,
  insideDatasetBbox,
  isGeneratedName,
  isOfferableGate,
  isTrustedForSuggestions,
  normaliseQuery,
  roadDisplayName,
  type RawSuggestion,
  type Suggestion,
} from "./malir-geo-rules";

export const MALIR_LAYERS = [
  "boundaries",
  "roads",
  "intersections",
  "chowks",
  "gates",
  "places",
  "galis",
] as const;
export type MalirLayerName = (typeof MALIR_LAYERS)[number];

type FeatureCollection = {
  type: "FeatureCollection";
  features: unknown[];
  dataset_version: string;
  attribution: string;
};

export type SnapResult = {
  road_segment_id: string;
  road_name: string | null;
  approximate: boolean;
  hint: string | null;
  road_class: string;
  snapped_lat: number;
  snapped_lon: number;
  distance_m: number;
};

const AUTOCOMPLETE_SQL = `
WITH q AS (SELECT lower($1::text) AS q),
hits AS (
  SELECT s.id, s.name, s.kind, s.phase_id, s.confidence_level::text AS confidence_level, s.geom,
         similarity(lower(s.name), q.q) + CASE WHEN lower(s.name) LIKE q.q || '%' THEN 0.5 ELSE 0 END AS score
  FROM geo.search_index s, q
  WHERE s.kind <> 'alias' AND (lower(s.name) % q.q OR lower(s.name) LIKE '%' || q.q || '%')
  UNION ALL
  SELECT t.id, t.name, t.kind, t.phase_id, t.confidence_level::text, t.geom,
         similarity(lower(a.alias), q.q) + CASE WHEN lower(a.alias) LIKE q.q || '%' THEN 0.5 ELSE 0 END
  FROM geo.alternative_names a
  JOIN geo.search_index t ON t.id = a.entity_id AND t.kind <> 'alias', q
  WHERE lower(a.alias) % q.q OR lower(a.alias) LIKE '%' || q.q || '%'
),
best AS (
  SELECT DISTINCT ON (id, kind) * FROM hits ORDER BY id, kind, score DESC
)
SELECT b.id, b.name, b.kind, b.confidence_level,
       ST_Y(b.geom) AS lat, ST_X(b.geom) AS lon,
       (b.score + CASE b.confidence_level WHEN 'HIGH' THEN 0.05 WHEN 'MEDIUM' THEN 0.03 ELSE 0 END)::float8 AS score,
       CASE WHEN b.kind IN ('area','phase') THEN NULL
            -- Residual or unverified sub-areas are not shown as a location; use the area name.
            WHEN p.id IS NULL OR p.entity_type = 'mc_sub_area_residual' OR p.confidence_level NOT IN ('HIGH','MEDIUM')
              THEN coalesce(ar.name, pa.name)
            ELSE p.name END AS context,
       c.name_is_generated
FROM best b
LEFT JOIN geo.phases p ON p.id = b.phase_id
LEFT JOIN geo.areas pa ON pa.id = p.area_id
LEFT JOIN geo.search_index si ON si.id = b.id AND si.kind = b.kind
LEFT JOIN geo.areas ar ON ar.id = si.area_id AND ar.geom IS NOT NULL
LEFT JOIN geo.chowks c ON b.kind = 'chowk' AND c.id = b.id
ORDER BY
  CASE
    WHEN b.kind LIKE 'place:%' THEN 0
    WHEN b.kind = 'chowk' THEN 1
    WHEN b.kind = 'gate' THEN 2
    WHEN b.kind IN ('phase', 'area', 'block') THEN 3
    WHEN b.kind = 'road' THEN 4
    WHEN b.kind = 'gali' THEN 5
    ELSE 6
  END,
  score DESC,
  b.name
LIMIT $2`;

const SNAP_SQL = `
WITH p AS (SELECT ST_SetSRID(ST_MakePoint($2, $1), 4326) AS g),
c AS (
  SELECT r.id, r.name, r.name_is_generated, r.locator_label, r.road_class, r.geom
  FROM geo.road_segments r, p
  WHERE r.category <> 'LANE_PATH'
  ORDER BY r.geom <-> p.g LIMIT 8
)
SELECT c.id, c.name, c.name_is_generated, c.locator_label, c.road_class,
       ST_Y(sp) AS lat, ST_X(sp) AS lon,
       ST_Distance(p.g::geography, sp::geography) AS distance_m
FROM c, p, LATERAL ST_ClosestPoint(c.geom, p.g) AS sp
WHERE ST_DWithin(p.g::geography, c.geom::geography, $3)
ORDER BY distance_m LIMIT 1`;

const LAYER_SQL: Record<MalirLayerName, string> = {
  boundaries: `
    SELECT id, name, 'area' AS level, confidence_level::text AS confidence, ST_AsGeoJSON(geom, 6)::json AS g
      FROM geo.areas WHERE geom IS NOT NULL
    UNION ALL
    SELECT id, name, CASE WHEN entity_type LIKE 'askari%' THEN 'askari_phase' ELSE 'sub_area' END,
           confidence_level::text, ST_AsGeoJSON(geom, 6)::json
      FROM geo.phases WHERE geom IS NOT NULL AND GeometryType(geom) LIKE '%POLYGON' AND entity_type <> 'mc_sub_area_residual'
    UNION ALL
    SELECT id, name, 'block', confidence_level::text, ST_AsGeoJSON(geom, 6)::json
      FROM geo.blocks WHERE geom IS NOT NULL AND GeometryType(geom) LIKE '%POLYGON'`,
  roads: `
    SELECT id, name, name_is_generated, locator_label, road_class, category,
           confidence_level::text AS confidence, ST_AsGeoJSON(geom, 6)::json AS g
      FROM geo.road_segments`,
  intersections: `
    SELECT id, junction_type, degree, connected_road_names, ST_AsGeoJSON(geom, 6)::json AS g
      FROM geo.intersections`,
  chowks: `
    SELECT id, name, name_is_generated, chowk_type, confidence_level::text AS confidence,
           ST_AsGeoJSON(geom, 6)::json AS g
      FROM geo.chowks`,
  gates: `
    SELECT id, name, entity_type, confidence_level::text AS confidence, latitude AS lat, longitude AS lon,
           ST_AsGeoJSON(geom, 6)::json AS g
      FROM geo.gates WHERE entity_type = 'checkpost' AND geom IS NOT NULL`,
  places: `
    SELECT id, name, category, confidence_level::text AS confidence, ST_AsGeoJSON(geom, 6)::json AS g
      FROM geo.directory WHERE geom IS NOT NULL`,
  galis: `
    SELECT id, label, parent_road, gali_no, confidence_level::text AS confidence,
           ST_AsGeoJSON(ST_PointOnSurface(geom), 6)::json AS g
      FROM geo.gali_index WHERE geom IS NOT NULL`,
};

type Row = Record<string, unknown>;

function feature(id: string, geometry: unknown, properties: Record<string, unknown>) {
  return { type: "Feature", id, geometry, properties: { id, ...properties } };
}

/**
 * Read-only access to the separate `malir_cantt_askari` PostGIS database
 * (GEO_DATABASE_URL). Never touches the main Prisma database. When the
 * variable is unset the dataset is simply "unavailable": endpoints answer 503
 * and geocoding search carries on without local results.
 */
@Injectable()
export class MalirGeoService implements OnModuleDestroy {
  private readonly logger = new Logger(MalirGeoService.name);
  private readonly pool: Pool | null;
  private readonly autocompleteCache = new TtlCache<Suggestion[]>(10 * 60_000, 2000);
  private readonly layerCache = new Map<MalirLayerName, Promise<FeatureCollection>>();
  private graphPromise: Promise<RoadGraph> | null = null;
  private versionPromise: Promise<string> | null = null;

  constructor() {
    const url = (process.env.GEO_DATABASE_URL ?? "").trim();
    this.pool = url
      ? new Pool({
          connectionString: url,
          max: Number(process.env.GEO_DATABASE_POOL_MAX ?? 5) || 5,
          idleTimeoutMillis: 30_000,
          connectionTimeoutMillis: 2_000,
          statement_timeout: 3_000,
          application_name: "commucircle-api-geo",
        })
      : null;
    this.pool?.on("error", (err) => this.logger.warn(`geo pool error: ${err.message}`));
  }

  get enabled() {
    return this.pool !== null;
  }

  async onModuleDestroy() {
    await this.pool?.end().catch(() => undefined);
  }

  private async query<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
    if (!this.pool) {
      throw new ServiceUnavailableException({
        code: "GEO_DATASET_UNAVAILABLE",
        message: "Local area map data is not configured.",
      });
    }
    try {
      const res = await this.pool.query(sql, params);
      return res.rows as T[];
    } catch (err) {
      this.logger.warn(`geo query failed: ${(err as Error).message}`);
      throw new ServiceUnavailableException({
        code: "GEO_DATASET_UNAVAILABLE",
        message: "Local area map data is temporarily unavailable.",
      });
    }
  }

  /** Release tag from the source registry, e.g. "overture-2026-11-18.0". */
  datasetVersion(): Promise<string> {
    if (!this.versionPromise) {
      this.versionPromise = this.query<{ release: string | null }>(
        `SELECT max(release) AS release FROM geo.data_sources WHERE release IS NOT NULL`,
      )
        .then((r) => (r[0]?.release ? `overture-${r[0].release}` : "unknown"))
        .catch((e) => {
          this.versionPromise = null;
          throw e;
        });
    }
    return this.versionPromise;
  }

  private async envelope<T extends object>(body: T) {
    return { ...body, dataset_version: await this.datasetVersion(), attribution: DATASET_ATTRIBUTION };
  }

  // ── Search ───────────────────────────────────────────────────────────

  async suggest(q: string, limit = 8, includeLowConfidence = false): Promise<Suggestion[]> {
    const query = normaliseQuery(q).toLowerCase();
    if (query.length < 2) return [];
    const key = `${includeLowConfidence ? 1 : 0}|${limit}|${query}`;
    return this.autocompleteCache.getOrSet(key, async () => {
      // Over-fetch: rule filtering drops LOW/UNVERIFIED and duplicates afterwards.
      const rows = await this.query<RawSuggestion>(AUTOCOMPLETE_SQL, [query, limit * 4 + 10]);
      return filterSuggestions(
        rows.map((r) => ({ ...r, lat: r.lat == null ? null : Number(r.lat), lon: r.lon == null ? null : Number(r.lon), score: Number(r.score) })),
        { includeLowConfidence, limit, query },
      );
    });
  }

  async autocomplete(q: string, limit: number, includeLowConfidence: boolean) {
    const results = await this.suggest(q, limit, includeLowConfidence);
    return this.envelope({ query: normaliseQuery(q), results });
  }

  // ── Location ─────────────────────────────────────────────────────────

  async snapToRoad(lat: number, lon: number, maxM = 300): Promise<SnapResult | null> {
    const rows = await this.query<{
      id: string;
      name: string | null;
      name_is_generated: boolean;
      locator_label: string | null;
      road_class: string;
      lat: number;
      lon: number;
      distance_m: number;
    }>(SNAP_SQL, [lat, lon, maxM]);
    const r = rows[0];
    if (!r) return null;
    const display = roadDisplayName(r);
    return {
      road_segment_id: r.id,
      road_name: display.name,
      approximate: display.approximate,
      hint: display.approximate ? APPROXIMATE_HINT : null,
      road_class: r.road_class,
      snapped_lat: Number(r.lat),
      snapped_lon: Number(r.lon),
      distance_m: Math.round(Number(r.distance_m) * 10) / 10,
    };
  }

  async snap(lat: number, lon: number, maxM: number) {
    return this.envelope({ request: { lat, lon, max_distance_m: maxM }, response: await this.snapToRoad(lat, lon, maxM) });
  }

  async hierarchyAt(lat: number, lon: number) {
    const rows = await this.query<{ level: number; id: string; name: string }>(
      `SELECT level, id, name FROM geo.locate($1, $2)`,
      [lat, lon],
    );
    return rows.map((r) => ({ level: Number(r.level), id: r.id, name: r.name }));
  }

  async nearbyItems(lat: number, lon: number, radiusM: number, limit: number) {
    const rows = await this.query<{ id: string; name: string; kind: string; category: string | null; confidence: string; distance_m: number; lat: number; lon: number }>(
      `WITH p AS (SELECT ST_SetSRID(ST_MakePoint($2, $1), 4326) AS g)
       SELECT d.id, d.name, 'place' AS kind, d.category, d.confidence_level::text AS confidence,
              ST_Distance(p.g::geography, d.geom::geography) AS distance_m,
              ST_Y(d.geom) AS lat, ST_X(d.geom) AS lon
         FROM geo.directory d, p
        WHERE d.confidence_level IN ('HIGH','MEDIUM')
          AND ST_DWithin(p.g::geography, d.geom::geography, $3)
       UNION ALL
       SELECT c.id, c.name, 'chowk', NULL, c.confidence_level::text,
              ST_Distance(p.g::geography, c.geom::geography), ST_Y(c.geom), ST_X(c.geom)
         FROM geo.chowks c, p
        WHERE c.confidence_level IN ('HIGH','MEDIUM')
          AND ST_DWithin(p.g::geography, c.geom::geography, $3)
       ORDER BY distance_m LIMIT $4`,
      [lat, lon, radiusM, limit * 2],
    );
    return rows
      .filter((r) => !isGeneratedName(r.name))
      .slice(0, limit)
      .map((r) => ({
        id: r.id,
        name: r.name,
        kind: r.kind,
        category: r.category,
        confidence: r.confidence,
        distance_m: Math.round(Number(r.distance_m)),
        lat: Number(r.lat),
        lon: Number(r.lon),
      }));
  }

  async nearby(lat: number, lon: number, radiusM: number, limit: number) {
    return this.envelope({ lat, lon, radius_m: radiusM, results: await this.nearbyItems(lat, lon, radiusM, limit) });
  }

  /** Pickup/drop-off identification: hierarchy + nearest road + a landmark hint. */
  async reverse(lat: number, lon: number) {
    if (!insideDatasetBbox(lat, lon)) {
      return this.envelope({ lat, lon, inside_dataset: false, hierarchy: [], nearest_road: null, landmark_hint: null, label: null });
    }
    const [hierarchy, nearestRoad, nearbyPlaces] = await Promise.all([
      this.hierarchyAt(lat, lon),
      this.snapToRoad(lat, lon, 150),
      this.nearbyItems(lat, lon, 180, 5),
    ]);
    // Prefer real places (masjid, shop, …) over approximate gali road locators.
    const landmark =
      nearbyPlaces.find((p) => p.kind === "place" && p.distance_m <= 120) ??
      nearbyPlaces.find((p) => p.distance_m <= 80) ??
      null;
    const area = [...hierarchy].reverse().find((h) => !/unassigned/i.test(h.name)) ?? null;
    const parts: string[] = [];
    if (landmark) {
      parts.push(landmark.distance_m <= 50 ? landmark.name : `Near ${landmark.name}`);
    } else if (nearestRoad?.road_name && !nearestRoad.approximate) {
      parts.push(nearestRoad.road_name.split(" · ")[0]!);
    } else if (nearestRoad?.road_name) {
      // Approximate gali locator — only if nothing better is nearby.
      const road = nearestRoad.road_name.split(" · ")[0]!;
      parts.push(`${road} (approx.)`);
    }
    if (area && !parts.some((p) => p.includes(area.name))) parts.push(area.name);
    return this.envelope({
      lat,
      lon,
      inside_dataset: hierarchy.length > 0,
      hierarchy,
      nearest_road: nearestRoad,
      landmark_hint: landmark,
      label: parts.length ? parts.join(", ") : null,
      approximate: Boolean(nearestRoad?.approximate && !landmark),
    });
  }

  // ── Browse ───────────────────────────────────────────────────────────

  async hierarchy(areaId: string | undefined) {
    const phases = await this.query<{ id: string; name: string; entity_type: string; area_id: string; confidence: string; lat: number | null; lon: number | null }>(
      `SELECT id, name, entity_type, area_id, confidence_level::text AS confidence,
              CASE WHEN geom IS NULL THEN NULL ELSE ST_Y(ST_PointOnSurface(geom)) END AS lat,
              CASE WHEN geom IS NULL THEN NULL ELSE ST_X(ST_PointOnSurface(geom)) END AS lon
         FROM geo.phases
        WHERE ($1::text IS NULL OR area_id = $1 OR located_in_area_id = $1)
          AND entity_type <> 'mc_sub_area_residual'
        ORDER BY name`,
      [areaId ?? null],
    );
    const blocks = await this.query<{ id: string; name: string; phase_id: string; confidence: string }>(
      `SELECT id, name, phase_id, confidence_level::text AS confidence FROM geo.blocks ORDER BY name`,
    );
    return this.envelope({
      area: areaId ?? null,
      phases: phases
        .filter((p) => isTrustedForSuggestions(p.confidence))
        .map((p) => ({
          ...p,
          lat: p.lat == null ? null : Number(p.lat),
          lon: p.lon == null ? null : Number(p.lon),
          blocks: blocks.filter((b) => b.phase_id === p.id && isTrustedForSuggestions(b.confidence)),
        })),
    });
  }

  async placesByCategory(category: string, area: string | undefined, lat?: number, lon?: number, limit = 50, includeLow = false) {
    const rows = await this.query<{ id: string; name: string; category: string; phase_id: string | null; block_id: string | null; confidence_level: string; distance_m: number | null; lat: number; lon: number }>(
      `SELECT id, name, category, phase_id, block_id, confidence_level::text AS confidence_level, distance_m, lat, lon
         FROM geo.places_by_category($1, $2, $3, $4, $5)`,
      [category, area ?? null, lat ?? null, lon ?? null, Math.min(200, limit * 2)],
    );
    const results = rows
      .filter((r) => !isGeneratedName(r.name) && (includeLow || isTrustedForSuggestions(r.confidence_level)))
      .slice(0, limit)
      .map((r) => ({
        ...r,
        distance_m: r.distance_m == null ? null : Math.round(Number(r.distance_m)),
        lat: Number(r.lat),
        lon: Number(r.lon),
      }));
    return this.envelope({ category: category.toUpperCase(), area: area ?? null, results });
  }

  async categories() {
    const rows = await this.query<{ category: string; count: string }>(
      `SELECT category, count(*) FROM geo.directory WHERE confidence_level IN ('HIGH','MEDIUM') GROUP BY 1 ORDER BY 1`,
    );
    return this.envelope({ categories: rows.map((r) => ({ category: r.category, count: Number(r.count) })) });
  }

  async chowks(area: string | undefined) {
    const rows = await this.query<{ id: string; name: string; name_is_generated: boolean; chowk_type: string; confidence: string; phase_id: string | null; lat: number; lon: number }>(
      `SELECT id, name, name_is_generated, chowk_type, confidence_level::text AS confidence, phase_id,
              ST_Y(geom) AS lat, ST_X(geom) AS lon
         FROM geo.chowks
        WHERE ($1::text IS NULL OR area_id = $1 OR phase_id = $1)
        ORDER BY name_is_generated, name`,
      [area ?? null],
    );
    const results = rows
      .filter((r) => !/\bunnamed\b/i.test(r.name) && !r.name.startsWith("[GENERATED]"))
      .map((r) => ({
        ...r,
        lat: Number(r.lat),
        lon: Number(r.lon),
        hint: r.name_is_generated ? DESCRIPTIVE_HINT : null,
      }));
    return this.envelope({ area: area ?? null, results });
  }

  async gates(area: string | undefined) {
    const rows = await this.query<{ id: string; name: string; entity_type: string; confidence: string; lat: number | null; lon: number | null; notes: string | null }>(
      `SELECT id, name, entity_type, confidence_level::text AS confidence, latitude AS lat, longitude AS lon, notes
         FROM geo.gates
        WHERE entity_type = 'checkpost' AND ($1::text IS NULL OR area_id = $1)
        ORDER BY id`,
      [area ?? null],
    );
    const results = rows
      .map((r) => ({ ...r, lat: r.lat == null ? null : Number(r.lat), lon: r.lon == null ? null : Number(r.lon) }))
      .filter(isOfferableGate)
      .map((r) => ({
        id: r.id,
        name: r.name,
        confidence: r.confidence,
        lat: r.lat,
        lon: r.lon,
        unconfirmed: true,
        hint: UNCONFIRMED_GATE_HINT,
      }));
    return this.envelope({ area: area ?? null, type: "checkpost", results });
  }

  async featureById(id: string) {
    const tables = [
      "areas", "phases", "blocks", "roads", "road_segments", "intersections", "gates",
      "chowks", "gali_index", "directory", "landmarks", "public_pois",
    ];
    for (const t of tables) {
      const rows = await this.query(
        `SELECT to_jsonb(x) - 'geom' AS props, ST_AsGeoJSON(x.geom, 6)::json AS geometry FROM geo.${t} x WHERE x.id = $1`,
        [id],
      );
      const row = rows[0] as { props: Record<string, unknown>; geometry: unknown } | undefined;
      if (row) {
        const props = { ...row.props };
        if (typeof props.name === "string" && isGeneratedName(props.name)) props.name = null;
        return this.envelope({ table: t, feature: feature(id, row.geometry, props) });
      }
    }
    return null;
  }

  // ── Map layers ───────────────────────────────────────────────────────

  /** Whole layer as GeoJSON. The dataset is static, so each layer is built once per process. */
  layer(name: MalirLayerName): Promise<FeatureCollection> {
    let cached = this.layerCache.get(name);
    if (!cached) {
      cached = this.buildLayer(name).catch((e) => {
        this.layerCache.delete(name);
        throw e;
      });
      this.layerCache.set(name, cached);
    }
    return cached;
  }

  private async buildLayer(name: MalirLayerName): Promise<FeatureCollection> {
    const rows = await this.query(LAYER_SQL[name]);
    const features: unknown[] = [];
    for (const r of rows as Record<string, any>[]) {
      switch (name) {
        case "roads": {
          const d = roadDisplayName(r as { name: string | null; name_is_generated: boolean; locator_label: string | null });
          features.push(
            feature(r.id, r.g, {
              name: d.name ? d.name.split(" · ")[0] : null,
              approximate: d.approximate,
              road_class: r.road_class,
              category: r.category,
              confidence: r.confidence,
            }),
          );
          break;
        }
        case "chowks":
          if (/\bunnamed\b/i.test(r.name) || String(r.name).startsWith("[GENERATED]")) {
            features.push(feature(r.id, r.g, { name: null, chowk_type: r.chowk_type, confidence: r.confidence }));
          } else {
            features.push(feature(r.id, r.g, { name: r.name, descriptive: r.name_is_generated, chowk_type: r.chowk_type, confidence: r.confidence }));
          }
          break;
        case "gates":
          if (isOfferableGate(r as any)) {
            features.push(feature(r.id, r.g, { name: r.name, confidence: r.confidence, unconfirmed: true }));
          }
          break;
        case "places":
          if (!isGeneratedName(r.name)) {
            features.push(feature(r.id, r.g, { name: r.name, category: r.category, confidence: r.confidence, trusted: isTrustedForSuggestions(r.confidence) }));
          }
          break;
        case "galis":
          features.push(feature(r.id, r.g, { name: String(r.label).split(" · ")[0], label: r.label, approximate: true, confidence: r.confidence }));
          break;
        case "intersections":
          features.push(feature(r.id, r.g, { junction_type: r.junction_type, degree: r.degree }));
          break;
        case "boundaries":
          features.push(feature(r.id, r.g, { name: isGeneratedName(r.name) ? null : r.name, level: r.level, confidence: r.confidence }));
          break;
      }
    }
    return { type: "FeatureCollection", features, dataset_version: await this.datasetVersion(), attribution: DATASET_ATTRIBUTION };
  }

  // ── Routing ──────────────────────────────────────────────────────────

  private graph(): Promise<RoadGraph> {
    if (!this.graphPromise) {
      this.graphPromise = this.query<{ id: string; source: number; target: number; length_m: number; name: string | null; name_is_generated: boolean; locator_label: string | null; road_class: string }>(
        `SELECT id, source_node AS source, target_node AS target, length_m, name, name_is_generated, locator_label, road_class
           FROM geo.road_segments
          WHERE source_node IS NOT NULL AND target_node IS NOT NULL AND category <> 'LANE_PATH'`,
      )
        .then((rows) => {
          const edges: GraphEdge[] = rows.map((r) => ({
            id: r.id,
            source: Number(r.source),
            target: Number(r.target),
            lengthM: Number(r.length_m),
            name: roadDisplayName(r).name?.split(" · ")[0] ?? "Unnamed road",
            approximate: roadDisplayName(r).approximate,
            roadClass: r.road_class,
          }));
          const g = new RoadGraph(edges);
          this.logger.log(`road graph loaded: ${g.edgeCount} edges`);
          return g;
        })
        .catch((e) => {
          this.graphPromise = null;
          throw e;
        });
    }
    return this.graphPromise;
  }

  /** Nearest routable node to a point (start or end of the nearest drivable segment). */
  private async nearestNode(lat: number, lon: number) {
    const rows = await this.query<{ node: number; distance_m: number }>(
      `WITH p AS (SELECT ST_SetSRID(ST_MakePoint($2, $1), 4326) AS g)
       SELECT n.id AS node, ST_Distance(p.g::geography, n.geom::geography) AS distance_m
         FROM geo.road_nodes n, p
        WHERE EXISTS (SELECT 1 FROM geo.road_segments r
                       WHERE (r.source_node = n.id OR r.target_node = n.id) AND r.category <> 'LANE_PATH')
        ORDER BY n.geom <-> p.g LIMIT 1`,
      [lat, lon],
    );
    return rows[0] ? { node: Number(rows[0].node), distanceM: Number(rows[0].distance_m) } : null;
  }

  async route(from: { lat: number; lon: number; label?: string }, to: { lat: number; lon: number; label?: string }) {
    const [graph, a, b] = await Promise.all([this.graph(), this.nearestNode(from.lat, from.lon), this.nearestNode(to.lat, to.lon)]);
    const request = { from, to };
    if (!a || !b || a.distanceM > 1000 || b.distanceM > 1000) {
      return this.envelope({ request, response: null, reason: "OUTSIDE_DATASET" });
    }
    const path = graph.shortestPath(a.node, b.node);
    if (!path) return this.envelope({ request, response: null, reason: "NOT_CONNECTED" });

    const geometry = path.edges.length
      ? await this.query<{ g: unknown }>(
          `SELECT ST_AsGeoJSON(ST_LineMerge(ST_Collect(geom ORDER BY array_position($1::text[], id))), 6)::json AS g
             FROM geo.road_segments WHERE id = ANY($1::text[])`,
          [path.edges.map((e) => e.id)],
        ).then((r) => r[0]?.g ?? null)
      : null;
    return this.envelope({
      request,
      response: {
        length_m: Math.round(path.lengthM),
        access_m: { from: Math.round(a.distanceM), to: Math.round(b.distanceM) },
        edges: toRouteEdges(path.edges, (e) => e.name),
        geometry,
        caveat: ROUTE_CAVEAT,
      },
    });
  }
}
