/**
 * Pure conversions between the geocoding search response, a manual map
 * pin, and the picker's unified {@link LocationCandidate} / the route
 * draft's {@link PlacePoint}. No React, no fetch — unit-testable directly.
 */
import type { GeocodeResultItem } from "@/features/places/geocoding-types";
import type { LocationCandidate } from "@/features/places/types";
import type { PlacePoint } from "@/features/routes/types";

export function geocodeItemToCandidate(item: GeocodeResultItem): LocationCandidate {
  return {
    source: item.source,
    placeId: item.placeId,
    name: item.name,
    address: item.address,
    lat: item.lat,
    lng: item.lng,
    category: item.category,
  };
}

const CATALOG_PREFIX = "catalog:";

/** Rebuild a preview row from a point already stored on the route draft. */
export function placePointToCandidate(point: PlacePoint): LocationCandidate {
  const catalogId = point.placeId?.startsWith(CATALOG_PREFIX)
    ? point.placeId.slice(CATALOG_PREFIX.length)
    : null;
  return {
    source: catalogId ? "catalog" : "manual",
    placeId: catalogId,
    name: point.address,
    address: point.address,
    lat: point.lat,
    lng: point.lng,
  };
}

/**
 * Replace the label on a pin without moving it. Returns the same object
 * when the pin is a different point, so a late reverse lookup cannot
 * relabel a newer selection.
 */
export function relabelPinnedPoint<T extends { lat: number; lng: number; address: string }>(
  point: T | null,
  lat: number,
  lng: number,
  address: string,
): T | null {
  if (!point) return point;
  if (Math.abs(point.lat - lat) > 1e-5 || Math.abs(point.lng - lng) > 1e-5) return point;
  if (point.address === address) return point;
  return { ...point, address };
}

/**
 * A manually dropped pin, before or after reverse geocoding fills in a
 * label. `address` falls back to raw coordinates so the UI always has
 * something to show, per the "manual pin" priority tier.
 */
export function manualPinCandidate(
  lat: number,
  lng: number,
  address: string | null,
): LocationCandidate {
  return {
    source: "manual",
    placeId: null,
    name: address ?? `Pinned location (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
    address: address ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    lat,
    lng,
  };
}

/**
 * `placeId` is namespaced so a catalogue id can never be confused with a
 * legacy/local one, matching `catalogPlaceToPoint` in places-api.ts.
 */
export function locationCandidateToPlacePoint(
  candidate: LocationCandidate,
  radiusMeters = 200,
): PlacePoint {
  return {
    address: candidate.address,
    lat: candidate.lat,
    lng: candidate.lng,
    placeId: candidate.placeId ? `catalog:${candidate.placeId}` : null,
    radiusMeters,
    arrivalTime: null,
  };
}
