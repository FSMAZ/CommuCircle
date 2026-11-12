import { useQuery } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";

import type {
  GeocodeSearchParams,
  GeocodeSearchResponse,
  ReverseGeocodeResponse,
} from "@/features/places/geocoding-types";
import {
  MIN_QUERY_LENGTH,
  SearchGeneration,
  shouldSearch,
} from "@/features/places/location-search-logic";
import { apiRequest, ApiError } from "@/services/api/client";

function toQueryString(params: Record<string, string | number | undefined>) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    qs.set(key, String(value));
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

export function searchGeocode(params: GeocodeSearchParams, signal?: AbortSignal) {
  return apiRequest<GeocodeSearchResponse>(
    `/v1/geocoding/search${toQueryString({
      q: params.q,
      city: params.city,
      nearLat: params.near?.lat,
      nearLng: params.near?.lng,
      radiusM: params.near?.radiusM,
      limit: params.limit,
    })}`,
    { signal },
  );
}

export function reverseGeocode(
  lat: number,
  lng: number,
  city?: string,
  signal?: AbortSignal,
) {
  return apiRequest<ReverseGeocodeResponse>(
    `/v1/geocoding/reverse${toQueryString({ lat, lng, city })}`,
    { signal },
  );
}

export const geocodeKeys = {
  all: ["geocoding"] as const,
  search: (params: GeocodeSearchParams) => ["geocoding", "search", params] as const,
};

/**
 * Debounced-by-caller search hook: pass the *already-debounced* query text.
 * Mirrors `usePlaceSearch` (places-api.ts) — catalogue priority, external
 * fallback and de-duplication all happen server-side.
 */
export function useGeocodeSearch(params: GeocodeSearchParams, enabled = true) {
  const q = params.q.trim();
  return useQuery({
    queryKey: geocodeKeys.search({ ...params, q }),
    queryFn: ({ signal }) => searchGeocode({ ...params, q }, signal),
    enabled: enabled && shouldSearch(q),
    staleTime: 60_000,
  });
}

export { MIN_QUERY_LENGTH };

/**
 * One-shot reverse lookup (triggered by a map click, not a query key), with
 * the same loading/error pattern used by `route-planner-page.tsx`.
 */
export function useReverseGeocode() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const generation = useRef(new SearchGeneration());

  const reverse = useCallback(
    async (lat: number, lng: number, city?: string) => {
      const signal = generation.current.next();
      setLoading(true);
      setError(null);
      try {
        return await reverseGeocode(lat, lng, city, signal);
      } catch (err) {
        if (signal.aborted || (err instanceof DOMException && err.name === "AbortError")) {
          return null;
        }
        setError(err instanceof ApiError ? err.message : "Couldn’t describe that point.");
        return null;
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    },
    [],
  );

  return { reverse, loading, error };
}
