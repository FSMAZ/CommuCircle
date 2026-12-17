import {
  searchPakistanPlaces,
  type CityId,
  type PakistanPlaceHit,
} from "@/features/onboarding/pakistan-geo";
import { apiRequest } from "@/services/api/client";

import { searchCuratedLandmarks } from "./curated-landmarks";
import { mergePlaceSuggestions } from "./location-core";
import type { PlaceSuggestion } from "./types";

export {
  deviceLocationErrorMessage,
  mergePlaceSuggestions,
  requestDeviceLocation,
  selectedFromDraft,
  selectedToPatch,
  suggestionToSelected,
  type DeviceLocationFailure,
} from "./location-core";
export type { PlaceSuggestion, SelectedLocation } from "./types";

type NominatimApiResponse = {
  results: Array<{
    id: string;
    label: string;
    lat: number;
    lng: number;
    city?: string;
    area?: string;
    source: "nominatim";
  }>;
};

export function catalogHitsToSuggestions(
  hits: PakistanPlaceHit[],
): PlaceSuggestion[] {
  return hits.map((hit) => ({
    id: hit.id.startsWith("catalog:") ? hit.id : `catalog:${hit.id}`,
    label: hit.fullAddress,
    lat: hit.lat,
    lng: hit.lng,
    source: "catalog" as const,
    subtitle: hit.subtitle,
  }));
}

export function searchLocalPlaces(
  query: string,
  limit = 12,
  opts?: { cityId?: CityId | null },
): PlaceSuggestion[] {
  const q = query.trim();
  // Keep city focus while typing so Karachi users never see Lahore/Islamabad.
  const catalog = catalogHitsToSuggestions(
    searchPakistanPlaces(q, limit, {
      cityId: opts?.cityId ?? null,
    }),
  );
  return mergePlaceSuggestions(
    searchCuratedLandmarks(q, limit),
    catalog,
    limit,
  );
}

export async function searchRemotePlaces(
  query: string,
  limit = 10,
  opts?: { parts?: "numbered"; cityId?: string | null },
): Promise<PlaceSuggestion[] | null> {
  const q = query.trim();
  if (q.length < 2) return [];
  try {
    const parts = opts?.parts ? `&parts=${opts.parts}` : "";
    const city =
      opts?.cityId && opts.cityId.trim()
        ? `&city=${encodeURIComponent(opts.cityId.trim().toLowerCase())}`
        : "&city=karachi";
    const data = await apiRequest<NominatimApiResponse>(
      `/v1/geo/places/search?q=${encodeURIComponent(q)}&limit=${limit}${parts}${city}`,
    );
    return (data.results ?? []).map((item) => ({
      id: item.id,
      label: item.label,
      lat: item.lat,
      lng: item.lng,
      source: "nominatim" as const,
      subtitle: item.area
        ? `${item.area}, ${item.city ?? "Pakistan"}`
        : item.city,
    }));
  } catch {
    return null;
  }
}

type ReverseApiResponse = {
  result: {
    id: string;
    label: string;
    lat: number;
    lng: number;
    city?: string;
    area?: string;
    source: "nominatim";
  };
};

export async function reverseGeocodePlace(
  lat: number,
  lng: number,
): Promise<PlaceSuggestion | null> {
  try {
    const data = await apiRequest<ReverseApiResponse>(
      `/v1/geo/places/reverse?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`,
    );
    const item = data.result;
    if (!item) return null;
    return {
      id: item.id,
      label: item.label,
      lat: item.lat,
      lng: item.lng,
      source: "nominatim",
      subtitle: item.area
        ? `${item.area}, ${item.city ?? "Pakistan"}`
        : item.city,
    };
  } catch {
    return null;
  }
}
