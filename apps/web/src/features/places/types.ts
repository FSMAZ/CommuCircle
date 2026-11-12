/**
 * Predefined-location catalogue types (mirror of services/api/src/places).
 * Members only ever receive active, verified places.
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

export type PlaceCategory = (typeof PLACE_CATEGORIES)[number];

/** Human labels for category chips/filters. */
export const PLACE_CATEGORY_LABELS: Record<PlaceCategory, string> = {
  university: "University",
  college_school: "College",
  hospital: "Hospital",
  shopping_mall: "Mall",
  business_district: "Business district",
  residential_area: "Neighbourhood",
  airport: "Airport",
  railway_station: "Railway station",
  bus_terminal: "Bus terminal",
  landmark: "Landmark",
  other: "Place",
};

export type CatalogPlace = {
  id: string;
  slug: string;
  name: string;
  nameUr: string | null;
  aliases: string[];
  category: PlaceCategory;
  lat: number;
  lng: number;
  /** Recommended pickup point (e.g. main gate) when it differs from lat/lng. */
  pickup: { lat: number; lng: number; note: string | null } | null;
  cityId: string;
  area: string | null;
  address: string | null;
  verification: "desk_verified" | "field_verified";
  popularity: number;
};

export type PlaceSearchParams = {
  q?: string;
  category?: PlaceCategory;
  city?: string;
  area?: string;
  near?: { lat: number; lng: number; radiusM: number };
  limit?: number;
  offset?: number;
};

export type PlaceSearchResponse = {
  items: Array<CatalogPlace & { distanceMeters: number | null }>;
  limit: number;
  offset: number;
  hasMore: boolean;
  /** Must be shown wherever catalogue results are listed (ODbL). */
  attribution: string;
};

export type PopularPlacesResponse = {
  items: CatalogPlace[];
  attribution: string;
};

export type PlaceResponse = {
  place: CatalogPlace;
  attribution: string;
};

/**
 * One row the location autocomplete can produce, regardless of where it
 * came from (M4): our verified catalogue, the external geocoder fallback,
 * or a manually dropped map pin. `placeId` is only ever set for `catalog`,
 * so callers can tell a stable identity from a best-effort address string.
 */
export type LocationCandidateSource = "catalog" | "geocoder" | "manual";

export type LocationCandidate = {
  source: LocationCandidateSource;
  placeId: string | null;
  name: string;
  address: string;
  lat: number;
  lng: number;
  category?: string | null;
};
