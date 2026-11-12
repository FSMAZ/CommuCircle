import { BadRequestException } from "@nestjs/common";

type Point = { lat: number; lng: number };
type Kind = "pickup" | "dropoff";

function pointKey(point: Point) {
  return `${point.lat.toFixed(5)},${point.lng.toFixed(5)}`;
}

/**
 * Sort stops, keep pickups ahead of drop-offs, and reject a point that is
 * the same pin as another point on the route (5 decimal places, about a metre).
 * Nearby-but-different gates stay valid so an older saved route can still be edited.
 */
export function prepareRouteStops<T extends Point & { kind: Kind; sequence: number }>(
  home: Point,
  destination: Point,
  stops: readonly T[],
): T[] {
  if (pointKey(home) === pointKey(destination)) {
    throw new BadRequestException({
      code: "DUPLICATE_STOP",
      message: "Start and end are the same point.",
    });
  }

  const sorted = [...stops].sort((a, b) => a.sequence - b.sequence);
  const seen = new Set<string>([pointKey(home), pointKey(destination)]);
  let seenDropoff = false;
  for (const stop of sorted) {
    if (stop.kind === "dropoff") seenDropoff = true;
    if (stop.kind === "pickup" && seenDropoff) {
      throw new BadRequestException({
        code: "INVALID_STOP_ORDER",
        message: "Pickup stops must come before drop-off stops.",
      });
    }
    const key = pointKey(stop);
    if (seen.has(key)) {
      throw new BadRequestException({
        code: "DUPLICATE_STOP",
        message: "That point is already on this route.",
      });
    }
    seen.add(key);
  }
  return sorted;
}
