import { apiRequest } from "@/services/api/client";

export type CalculatedRouteResponse = {
  status: "ok" | "no_route" | "unavailable";
  approximate: boolean;
  encodedPolyline: string | null;
  distanceMeters: number | null;
  distanceKm: number | null;
  durationSeconds: number | null;
  durationMinutes: number | null;
  legs: Array<{ distanceMeters: number; durationSeconds: number }>;
  snapped: Array<{ lat: number; lng: number; distanceFromInputMeters: number }>;
  alternatives: Array<{
    encodedPolyline: string;
    distanceMeters: number;
    durationSeconds: number;
  }>;
  source: "osrm" | "straight_line";
  dataVersion: string | null;
  trafficAware: false;
  cached: boolean;
};

/**
 * Server-calculated road route. The response distance is the one that is
 * stored; this client does not send a distance of its own.
 */
export function calculateRoute(
  points: Array<{ lat: number; lng: number }>,
  signal?: AbortSignal,
) {
  return apiRequest<CalculatedRouteResponse>("/v1/routing/route", {
    method: "POST",
    body: { points },
    signal,
  });
}
