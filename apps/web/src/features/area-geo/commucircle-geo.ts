// Copied unchanged from geo-data/malir-cantt-askari/schemas/typescript/commucircle-geo.ts (dataset contract).
/**
 * CommuCircle geographic data contracts – Malir Cantt & Askari research database.
 * Provider-independent: coordinates are WGS84; GeoJSON geometry uses [lon, lat].
 */

export type ConfidenceLevel = "HIGH" | "MEDIUM" | "LOW" | "UNVERIFIED";
export type VerificationStatus =
  | "VERIFIED_MULTI_SOURCE" | "SOURCE_SUPPORTED" | "WEAK_EVIDENCE" | "DERIVED_FROM_SOURCE_DATA" | "NOT_VERIFIED";
export type RoadCategory = "MAIN" | "INTERNAL" | "STREET" | "LANE_PATH";
export type RoadClass =
  | "motorway" | "trunk" | "primary" | "secondary" | "tertiary" | "unclassified" | "residential" | "living_street"
  | "service" | "unknown" | "footway" | "path" | "track" | "steps" | "cycleway" | "pedestrian" | "bridleway";
export type JunctionType = "CROSSROAD" | "T_JUNCTION" | "ROUNDABOUT_JUNCTION" | "DEAD_END";
export type FacilityType =
  | "EDUCATION" | "HEALTH" | "WORSHIP" | "GOVERNMENT" | "SPORTS_PARK" | "MARKET_SHOPPING" | "FINANCE" | "TRANSPORT" | "FOOD" | "OTHER_COMMERCIAL";

export interface LatLon { lat: number; lon: number }
export type Geometry =
  | { type: "Point"; coordinates: [number, number] }
  | { type: "LineString"; coordinates: [number, number][] }
  | { type: "MultiLineString"; coordinates: [number, number][][] }
  | { type: "Polygon"; coordinates: [number, number][][] }
  | { type: "MultiPolygon"; coordinates: [number, number][][][] };

/** Fields present on every geographic record. NULL means "not available / NOT VERIFIED" – never guessed. */
export interface GeoFeatureBase {
  id: string;                         // stable project ID, e.g. "MC-GATE-CP5", "MC-SA01-BLK00-RS-0001"
  name: string;                       // real name, or "[GENERATED] <id>" when name_is_generated
  name_is_generated?: boolean;
  name_local?: string | null;         // Urdu script when available
  name_en?: string | null;            // English (source) or flagged transliteration
  name_aliases?: string[];
  entity_type: string;
  parent_id: string | null;
  area_id: string;                    // AREA-MC | AREA-ASK | ASK-P04 (flat exports) ...
  phase_id?: string | null;
  block_id?: string | null;
  latitude: number | null;
  longitude: number | null;
  geometry?: Geometry | null;
  source_id: string;                  // FK -> DataSource.id
  source_record?: string | null;      // e.g. OSM "w521848188@15", Overture place record ids
  source_url?: string | null;
  license?: string | null;
  confidence_level: ConfidenceLevel;
  confidence_score?: number | null;
  verification_status: VerificationStatus;
  last_verified_at: string;           // ISO date
  gmaps_url?: string | null;          // reference link only
  notes?: string | null;
}

export interface Area extends GeoFeatureBase { entity_type: "city" | "cantonment" | "housing_programme" }
export interface Phase extends GeoFeatureBase {
  entity_type: "mc_sub_area" | "mc_sub_area_residual" | "askari_phase" | "askari_phase_out_of_scope";
  located_in_area_id?: string | null;  // ASK-P05 -> AREA-MC
  cross_reference_id?: string | null;  // MC-SA-01 <-> ASK-P05
}
export interface Block extends GeoFeatureBase { entity_type: "askari_sector"; mc_sub_area_id?: string | null }

export interface RoadSegment extends GeoFeatureBase {
  road_id?: string | null;            // named-road aggregate
  road_class: RoadClass;
  category: RoadCategory;
  askari_phase_id?: string | null;
  askari_assignment?: "POLYGON_CONTAINMENT" | "ROAD_NAME_EVIDENCE" | null;
  segment_gers_id: string;            // Overture GERS id – stable across releases; use for updates
  part_index: number;
  source_node?: number;               // PostGIS road_nodes.id (routing)
  target_node?: number;
  start_lat: number; start_lon: number; end_lat: number; end_lon: number;
  length_m: number;
  length_in_scope_m: number;
  crosses_boundary: boolean;
  is_disconnected: boolean;
  connected_edge_ids: string[];
  geometry: { type: "LineString"; coordinates: [number, number][] };
}

export interface Intersection extends GeoFeatureBase {
  junction_type: JunctionType;
  degree: number;
  connector_gers_id: string;
  connected_road_segment_ids: string[];
  connected_road_names: string[];
}

export interface Gate extends GeoFeatureBase {
  entity_type: "checkpost" | "access_point_candidate";
  entrance_type: string;
  connected_roads: string[];
  connected_road_segment_ids: string[];
  nearby_landmarks: string[];
  distance_to_boundary_m: number | null;
  candidate_count: number;
  nearest_access_point_id?: string | null;
}

export interface Landmark extends GeoFeatureBase { landmark_type: string; overture_gers_id?: string | null }
export interface PublicFacility extends GeoFeatureBase {
  facility_type: FacilityType;
  basic_category: string | null;
  overture_gers_id: string;
  upstream_datasets: string[];
  duplicate_of?: string | null;
}

export interface DataSource {
  id: string; name: string; url: string; license: string; attribution: string;
  feature_types: string; upstream: string; status: string; release: string | null; collection_date: string;
}

// ---------------------------------------------------------------- API contracts
export interface AutocompleteItem { id: string; name: string; kind: "area" | "phase" | "block" | "gate" | "road" | "landmark" | "poi" | "alias"; score: number; lat: number | null; lon: number | null }
export interface AutocompleteResponse { query: string; results: AutocompleteItem[]; dataset_version: string; attribution: string }

export interface SnapRequest { lat: number; lon: number; max_distance_m?: number }
export interface SnapResult { road_segment_id: string; road_name: string; road_class: RoadClass; snapped_lat: number; snapped_lon: number; distance_m: number }
export interface SnapResponse { request: SnapRequest; response: SnapResult | null; dataset_version: string; attribution: string }

export interface HierarchyLevel { level: 1 | 2 | 3; id: string; name: string }
export interface ReverseGeocodeResponse { lat: number; lon: number; hierarchy: HierarchyLevel[]; nearest_road: SnapResult | null; dataset_version: string; attribution: string }

export interface NearbyItem { id: string; name: string; kind: "landmark" | "poi"; distance_m: number }

export interface RouteRequest { from: LatLon & { label?: string }; to: LatLon & { label?: string } }
export interface RouteEdge { seq: number; road_segment_id: string; name: string; road_class: RoadClass; length_m: number }
export interface RouteResponse { request: RouteRequest; response: { length_m: number; edges: RouteEdge[]; caveat: string } }

export interface PickupPoint {
  /** What CommuCircle should store for a ride pickup/drop-off. */
  raw: LatLon;                        // user tap / GPS
  snapped: SnapResult | null;         // nearest drivable road
  hierarchy: HierarchyLevel[];        // area > phase > block
  gate_id?: string | null;            // chosen entrance, if any
  landmark_hint?: NearbyItem | null;  // "near Askari V Masjid"
}
