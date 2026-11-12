/** Mirror of services/api/src/geocoding response shapes. */

export type GeocodeSource = "catalog" | "geocoder";

export type GeocodeResultItem = {
  source: GeocodeSource;
  /** Only set for `source: "catalog"` — a stable `Place.id`. */
  placeId: string | null;
  name: string;
  address: string;
  lat: number;
  lng: number;
  category: string | null;
};

export type GeocodeSearchResponse = {
  items: GeocodeResultItem[];
  providerUsed: string;
  /** True when the external provider errored; `items` is catalogue-only. */
  providerDegraded: boolean;
  /** Shown under the list when rows include catalogue or OSM-backed hits. */
  attribution: string | null;
};

export type ReverseGeocodeSource = "catalog" | "geocoder" | "none";

export type ReverseGeocodeResponse = {
  source: ReverseGeocodeSource;
  /** Human label, or null when nothing could describe the point (type a note). */
  address: string | null;
  lat: number;
  lng: number;
};

export type GeocodeSearchParams = {
  q: string;
  city?: string;
  near?: { lat: number; lng: number; radiusM: number };
  limit?: number;
};
