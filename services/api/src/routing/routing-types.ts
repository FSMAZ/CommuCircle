import type { LatLng } from "./polyline";

export type { LatLng };

export type RouteLeg = {
  distanceMeters: number;
  durationSeconds: number;
};

export type SnappedPoint = {
  lat: number;
  lng: number;
  distanceFromInputMeters: number;
};

export type RouteAlternative = {
  encodedPolyline: string;
  distanceMeters: number;
  durationSeconds: number;
};

export type RouteStatus = "ok" | "no_route" | "unavailable";

/**
 * Normalised route. `distanceMeters` and `durationSeconds` are the
 * authoritative figures. Kilometres and minutes are display rounding of
 * those same numbers. `trafficAware` is always false: this engine has no
 * live traffic feed.
 */
export type CalculatedRoute = {
  status: RouteStatus;
  approximate: boolean;
  encodedPolyline: string | null;
  distanceMeters: number | null;
  distanceKm: number | null;
  durationSeconds: number | null;
  durationMinutes: number | null;
  legs: RouteLeg[];
  snapped: SnappedPoint[];
  alternatives: RouteAlternative[];
  source: "osrm" | "straight_line";
  dataVersion: string | null;
  trafficAware: false;
  cached: boolean;
};

export type ProviderRoute = {
  encodedPolyline: string;
  distanceMeters: number;
  durationSeconds: number;
  legs: RouteLeg[];
  snapped: SnappedPoint[];
};

export class RoutingProviderError extends Error {
  constructor(
    message: string,
    readonly cause: "timeout" | "http" | "network" | "unavailable" | "circuit",
  ) {
    super(message);
    this.name = "RoutingProviderError";
  }
}

/** The engine answered, and the points are not connected by a road. */
export class NoRoadRoute extends Error {
  constructor() {
    super("No road route");
    this.name = "NoRoadRoute";
  }
}

export interface RoutingProvider {
  readonly name: string;
  /** False when no engine is configured. `route` must not be called. */
  readonly available: boolean;
  readonly dataVersion: string | null;
  route(points: LatLng[], alternatives: boolean): Promise<ProviderRoute[]>;
  /** Lightweight process check. Must not throw. */
  ping(): Promise<boolean>;
}
