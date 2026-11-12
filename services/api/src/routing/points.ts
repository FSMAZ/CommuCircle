import { BadRequestException } from "@nestjs/common";
import type { LatLng } from "./polyline";

/** Home + stops + destination. OSRM can take more; we cap the request. */
export const MAX_ROUTE_POINTS = 12;
/** Consecutive points closer than this are one stop (OSRM rejects duplicates). */
const COLLAPSE_METERS = 15;

/**
 * Pakistan, slightly padded. Road routing does not claim the rest of the world.
 * Karachi sits well inside this box.
 */
export const PAKISTAN_BOUNDS = {
  south: 23.4,
  west: 60.8,
  north: 37.2,
  east: 77.9,
};

function round5(n: number): number {
  return Math.round(n * 1e5) / 1e5;
}

function isRealPoint(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

function insidePakistan(lat: number, lng: number): boolean {
  return (
    lat >= PAKISTAN_BOUNDS.south &&
    lat <= PAKISTAN_BOUNDS.north &&
    lng >= PAKISTAN_BOUNDS.west &&
    lng <= PAKISTAN_BOUNDS.east
  );
}

function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Normalise a waypoint list before it is cached or sent to the engine.
 * Throws a 400-style error with a code and no raw coordinates in the message.
 */
export function prepareRoutePoints(input: readonly LatLng[]): LatLng[] {
  if (input.length < 2) {
    throw new BadRequestException({
      code: "NOT_ENOUGH_POINTS",
      message: "A route needs a start and an end.",
    });
  }
  if (input.length > MAX_ROUTE_POINTS) {
    throw new BadRequestException({
      code: "TOO_MANY_WAYPOINTS",
      message: `A road route can include at most ${MAX_ROUTE_POINTS} points.`,
    });
  }

  const rounded: LatLng[] = [];
  for (const point of input) {
    const lat = round5(point.lat);
    const lng = round5(point.lng);
    if (!isRealPoint(lat, lng)) {
      throw new BadRequestException({
        code: "INVALID_COORDINATES",
        message: "One of those points isn’t a valid location.",
      });
    }
    if (!insidePakistan(lat, lng)) {
      throw new BadRequestException({
        code: "OUTSIDE_SERVICE_AREA",
        message: "Road routing currently covers Pakistan.",
      });
    }
    const previous = rounded[rounded.length - 1];
    if (previous && haversineMeters(previous, { lat, lng }) < COLLAPSE_METERS) {
      continue;
    }
    rounded.push({ lat, lng });
  }

  if (rounded.length < 2) {
    throw new BadRequestException({
      code: "NOT_ENOUGH_POINTS",
      message: "Those points are the same place.",
    });
  }
  return rounded;
}
