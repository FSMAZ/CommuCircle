export type RoutePoint = { lat: number; lng: number };

/**
 * Stable key for a waypoint list. Five decimal places is about one metre,
 * so typing an address or dragging by a few centimetres does not refetch.
 */
export function routePointsKey(points: readonly RoutePoint[]): string {
  return points.map((point) => `${point.lat.toFixed(5)},${point.lng.toFixed(5)}`).join(";");
}

export type RoutePillPhase = "idle" | "loading" | "ok" | "no_route" | "unavailable" | "error";

export function routePillText(input: {
  phase: RoutePillPhase;
  hadRoute: boolean;
  distanceKm: number | null;
  durationMinutes: number | null;
}): string | null {
  if (input.phase === "idle") return null;
  if (input.phase === "loading") {
    return input.hadRoute ? "Updating route…" : "Calculating route…";
  }
  if (input.phase === "error") return "Couldn’t calculate the route";
  if (input.phase === "no_route") return "No road route";
  if (input.phase === "unavailable") return "Approximate path";
  if (input.distanceKm == null || input.durationMinutes == null) return "Approximate path";
  return `${input.distanceKm.toFixed(1)} km · ≈ ${input.durationMinutes} min, no live traffic`;
}
