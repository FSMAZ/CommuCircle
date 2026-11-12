/** Provider-neutral map types shared by every map implementation. */

export type LatLng = { lat: number; lng: number };

/** Road/route geometry reported by a map implementation to the route draft. */
export type RouteGeometry = {
  encodedPolyline: string | null;
  distanceMeters: number | null;
  durationSeconds: number | null;
  durationInTrafficSeconds?: number | null;
  /** True when the line is a guide, not a road the engine returned. */
  routeApproximate?: boolean;
};

export type MapProviderId = "google" | "maplibre";

/** Karachi — default centre when nothing else is known. */
export const DEFAULT_MAP_CENTER: LatLng = { lat: 24.8607, lng: 67.0011 };
