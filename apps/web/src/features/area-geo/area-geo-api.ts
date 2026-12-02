/**
 * Client for the Malir Cantt / Askari local dataset (`/v1/geo/*`,
 * services/api/src/malir-geo). Response shapes mirror the API; the dataset's
 * own record types live in ./commucircle-geo.ts.
 */
import type { ConfidenceLevel, LatLon } from "@/features/area-geo/commucircle-geo";
import { apiRequest } from "@/services/api/client";

export const AREA_GEO_ATTRIBUTION = "© OpenStreetMap contributors";

/** Dataset envelope (measured extent + ~1 km), same as the API's DATASET_BBOX. */
export const AREA_GEO_BBOX = { south: 24.836, west: 67.029, north: 24.986, east: 67.269 };

export const AREA_GEO_LAYERS = [
  "boundaries",
  "roads",
  "intersections",
  "chowks",
  "gates",
  "places",
  "galis",
] as const;
export type AreaGeoLayerName = (typeof AREA_GEO_LAYERS)[number];

type Envelope = { dataset_version: string; attribution: string };

export type AreaSuggestion = {
  id: string;
  name: string;
  kind: "area" | "phase" | "block" | "gate" | "road" | "chowk" | "gali" | "place";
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

export type AreaAutocompleteResponse = Envelope & { query: string; results: AreaSuggestion[] };

export type AreaSnapResult = {
  road_segment_id: string;
  road_name: string | null;
  approximate: boolean;
  hint: string | null;
  road_class: string;
  snapped_lat: number;
  snapped_lon: number;
  distance_m: number;
};

export type AreaReverseResponse = Envelope & {
  lat: number;
  lon: number;
  inside_dataset: boolean;
  hierarchy: Array<{ level: number; id: string; name: string }>;
  nearest_road: AreaSnapResult | null;
  landmark_hint: { id: string; name: string; distance_m: number } | null;
  label: string | null;
  approximate?: boolean;
};

export type AreaRouteResponse = Envelope & {
  request: { from: LatLon; to: LatLon };
  response: {
    length_m: number;
    access_m: { from: number; to: number };
    edges: Array<{ seq: number; road_segment_id: string; name: string; road_class: string; length_m: number }>;
    geometry: GeoJSON.Geometry | null;
    caveat: string;
  } | null;
  reason?: string;
};

export type AreaLayer = GeoJSON.FeatureCollection & Envelope;

export function boundsIntersectDataset(b: { south: number; west: number; north: number; east: number }) {
  return !(
    b.north < AREA_GEO_BBOX.south ||
    b.south > AREA_GEO_BBOX.north ||
    b.east < AREA_GEO_BBOX.west ||
    b.west > AREA_GEO_BBOX.east
  );
}

export function fetchAreaAutocomplete(q: string, signal?: AbortSignal, limit = 8) {
  return apiRequest<AreaAutocompleteResponse>(
    `/v1/geo/autocomplete?q=${encodeURIComponent(q)}&limit=${limit}`,
    { signal },
  );
}

export function fetchAreaReverse(lat: number, lon: number, signal?: AbortSignal) {
  return apiRequest<AreaReverseResponse>(`/v1/geo/reverse?lat=${lat}&lon=${lon}`, { signal });
}

export function fetchAreaRoute(from: LatLon, to: LatLon) {
  return apiRequest<AreaRouteResponse>(`/v1/geo/route`, { method: "POST", body: { from, to } });
}

/** Layers are static per dataset release: fetched once per page session. */
const layerCache = new Map<AreaGeoLayerName, Promise<AreaLayer>>();

export function fetchAreaLayer(name: AreaGeoLayerName): Promise<AreaLayer> {
  let p = layerCache.get(name);
  if (!p) {
    p = apiRequest<AreaLayer>(`/v1/geo/layers/${name}`).catch((e) => {
      layerCache.delete(name);
      throw e;
    });
    layerCache.set(name, p);
  }
  return p;
}
