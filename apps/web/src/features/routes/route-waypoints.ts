import type { RouteDraft } from "@/features/routes/types";

export function buildWaypoints(draft: RouteDraft) {
  if (!draft.home || !draft.destination) return null;
  const activeStops = draft.stops.filter((stop) => stop.address.trim());
  return [
    { lat: draft.home.lat, lng: draft.home.lng },
    ...activeStops.map((stop) => ({ lat: stop.lat, lng: stop.lng })),
    { lat: draft.destination.lat, lng: draft.destination.lng },
  ];
}

export function stopsFingerprint(draft: RouteDraft): string {
  return draft.stops
    .map((stop) => `${stop.clientId}:${stop.lat.toFixed(5)}:${stop.lng.toFixed(5)}`)
    .join("|");
}
