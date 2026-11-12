import {
  reverseGeocodeGoogle,
  searchGooglePlacesWithMeta,
  type PlacesSearchMeta,
} from "./google-places-search";
import { reverseLocalPlace, searchLocalPlaces } from "./local-places";
import type { LatLng, RouteResult, SearchHit } from "./types";

export type ReverseResult = {
  label: string;
  subtitle?: string;
  lat: number;
  lng: number;
  distanceMeters?: number | null;
  matchedPlace?: string | null;
  provider?: string;
};

export type SearchPlacesResult = {
  hits: SearchHit[];
  meta: PlacesSearchMeta;
};

const BASE = "/maps-api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Maps API ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function mapsHealth(): Promise<{ ok: boolean; osrm: boolean }> {
  try {
    return await request("/health");
  } catch {
    return { ok: false, osrm: false };
  }
}

/** Google Places (New) first; local curated only as last resort. */
export async function searchPlaces(q: string): Promise<SearchHit[]> {
  const { hits } = await searchPlacesDetailed(q);
  return hits;
}

export async function searchPlacesDetailed(
  q: string,
): Promise<SearchPlacesResult> {
  if (!q.trim()) return { hits: [], meta: { ok: true, reason: "empty" } };

  const google = await searchGooglePlacesWithMeta(q, 10);
  if (google.hits.length) return google;

  try {
    const data = await request<{ items: SearchHit[] }>(
      `/v1/search?q=${encodeURIComponent(q.trim())}`,
    );
    if (data.items?.length) {
      return {
        hits: data.items.map((i) => ({ ...i, kind: i.kind ?? "local" })),
        meta: { ok: true },
      };
    }
  } catch {
    /* ignore */
  }

  const local = searchLocalPlaces(q).map((i) => ({
    ...i,
    kind: "local" as const,
  }));
  if (local.length) {
    return { hits: local, meta: { ok: true } };
  }

  return {
    hits: [],
    meta: google.meta.ok
      ? { ok: true, reason: "empty" }
      : google.meta,
  };
}

export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<ReverseResult> {
  try {
    const g = await reverseGeocodeGoogle(lat, lng);
    if (g?.label) {
      return {
        label: g.label,
        subtitle: g.subtitle,
        lat,
        lng,
        provider: "google",
        matchedPlace: g.label,
      };
    }
  } catch {
    /* fall through */
  }

  try {
    const data = await request<ReverseResult>(
      `/v1/reverse?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`,
    );
    if (data?.label) return { ...data, lat, lng };
  } catch {
    /* fall through */
  }

  const local = reverseLocalPlace(lat, lng);
  return { ...local, lat, lng, provider: "local" };
}

export async function fetchRoute(input: {
  pickup: LatLng;
  destination: LatLng;
  stops: LatLng[];
}): Promise<RouteResult> {
  return request<RouteResult>("/v1/route", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function nearestOnRoute(input: {
  point: LatLng;
  route: [number, number][];
}): Promise<{
  nearest: LatLng;
  distanceMeters: number;
  alongRouteMeters: number;
}> {
  return request("/v1/nearest", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
