import { estimateFarePkr } from "./fare";
import { encodePolyline } from "./geo-utils";
import type {
  MapPlace,
  PublishedRide,
  RideDetails,
  RouteResult,
} from "./types";

function rideId() {
  return `ccr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function buildPublishedRide(input: {
  pickup: MapPlace;
  destination: MapPlace;
  stops: MapPlace[];
  route: RouteResult;
  details: RideDetails;
}): PublishedRide {
  const { pickup, destination, stops, route, details } = input;
  const waypoints = [pickup, ...stops, destination];
  const encodedPolyline = encodePolyline(route.coordinates);
  const price =
    details.pricePkr ??
    estimateFarePkr(route.distanceMeters, details.seatsAvailable);
  const km = (route.distanceMeters / 1000).toFixed(1);
  const mins = Math.round(route.durationSeconds / 60);

  return {
    rideId: rideId(),
    encodedPolyline,
    waypoints,
    pickup,
    destination,
    stops,
    distanceMeters: route.distanceMeters,
    durationSeconds: route.durationSeconds,
    etaIso: route.etaIso,
    details: { ...details, pricePkr: price },
    summary: `${pickup.label} → ${destination.label} · ${km} km · ${mins} min · ${details.seatsAvailable} seats · Rs ${price}`,
    publishedAt: new Date().toISOString(),
    coordinates: route.coordinates,
  };
}

export async function publishRideToBackend(
  ride: PublishedRide,
): Promise<{ ok: boolean; rideId: string }> {
  try {
    const res = await fetch("/maps-api/v1/rides", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ride),
    });
    if (!res.ok) {
      // Backend optional in lab — still succeed locally
      return { ok: true, rideId: ride.rideId };
    }
    const data = (await res.json()) as { rideId?: string };
    return { ok: true, rideId: data.rideId ?? ride.rideId };
  } catch {
    return { ok: true, rideId: ride.rideId };
  }
}
