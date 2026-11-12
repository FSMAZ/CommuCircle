import { useQuery } from "@tanstack/react-query";

import type {
  CatalogPlace,
  PlaceCategory,
  PlaceResponse,
  PlaceSearchParams,
  PlaceSearchResponse,
  PopularPlacesResponse,
} from "@/features/places/types";
import type { PlacePoint } from "@/features/routes/types";
import { apiRequest } from "@/services/api/client";

/** Server rejects 1-character queries; mirror that to avoid wasted calls. */
export const MIN_PLACE_QUERY_LENGTH = 2;

function toQueryString(params: Record<string, string | number | undefined>) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    qs.set(key, String(value));
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

export function searchPlaces(params: PlaceSearchParams, signal?: AbortSignal) {
  const q = params.q?.trim();
  return apiRequest<PlaceSearchResponse>(
    `/v1/places/search${toQueryString({
      q,
      category: params.category,
      city: params.city,
      area: params.area?.trim(),
      nearLat: params.near?.lat,
      nearLng: params.near?.lng,
      radiusM: params.near?.radiusM,
      limit: params.limit,
      offset: params.offset,
    })}`,
    { signal },
  );
}

export function getPopularPlaces(
  params: { city?: string; category?: PlaceCategory; limit?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PopularPlacesResponse>(
    `/v1/places/popular${toQueryString(params)}`,
    { signal },
  );
}

export function getPlace(id: string, signal?: AbortSignal) {
  return apiRequest<PlaceResponse>(`/v1/places/${encodeURIComponent(id)}`, {
    signal,
  });
}

/** Stable TanStack Query keys for the catalogue. */
export const placeKeys = {
  all: ["places"] as const,
  search: (params: PlaceSearchParams) => ["places", "search", params] as const,
  popular: (city?: string, category?: PlaceCategory) =>
    ["places", "popular", city ?? null, category ?? null] as const,
  detail: (id: string) => ["places", "detail", id] as const,
};

/**
 * Catalogue search hook (data layer only — UI arrives in M4/M6).
 * Callers should debounce `params.q` (≈250 ms) before passing it in.
 */
export function usePlaceSearch(params: PlaceSearchParams, enabled = true) {
  const q = params.q?.trim() ?? "";
  const hasText = q.length >= MIN_PLACE_QUERY_LENGTH;
  const hasFilter = Boolean(params.category || params.area || params.near);
  return useQuery({
    queryKey: placeKeys.search({ ...params, q }),
    queryFn: ({ signal }) => searchPlaces({ ...params, q }, signal),
    enabled: enabled && (hasText || (q.length === 0 && hasFilter)),
    staleTime: 5 * 60_000, // catalogue changes only via reviewed seeds
  });
}

export function usePopularPlaces(city?: string, category?: PlaceCategory) {
  return useQuery({
    queryKey: placeKeys.popular(city, category),
    queryFn: ({ signal }) => getPopularPlaces({ city, category }, signal),
    staleTime: 10 * 60_000,
  });
}

/**
 * Convert a catalogue place into the route draft's PlacePoint, using the
 * recommended pickup point when one exists. `placeId` is namespaced so it
 * can never be confused with legacy Google/local ids.
 */
export function catalogPlaceToPoint(
  place: CatalogPlace,
  radiusMeters = 200,
): PlacePoint {
  const at = place.pickup ?? { lat: place.lat, lng: place.lng };
  return {
    address: place.area ? `${place.name}, ${place.area}` : place.name,
    lat: at.lat,
    lng: at.lng,
    placeId: `catalog:${place.id}`,
    radiusMeters,
    arrivalTime: null,
  };
}
