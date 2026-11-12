import {
  DUPLICATE_STOP_METERS,
  MAX_STOPS,
  MIN_ROUTE_METERS,
} from "./constants";
import { haversineMeters, isNearDuplicate } from "./geo-utils";
import type {
  MapPlace,
  RideDetails,
  RouteResult,
  ValidationIssue,
} from "./types";

export function validateRideDraft(input: {
  pickup: MapPlace | null;
  destination: MapPlace | null;
  stops: MapPlace[];
  route: RouteResult | null;
  details: RideDetails;
  requireDetails?: boolean;
}): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const { pickup, destination, stops, route, details, requireDetails } = input;

  if (!pickup) {
    issues.push({ field: "pickup", message: "Pickup location is required." });
  } else if (!Number.isFinite(pickup.lat) || !Number.isFinite(pickup.lng)) {
    issues.push({ field: "pickup", message: "Pickup location is invalid." });
  }

  if (!destination) {
    issues.push({
      field: "destination",
      message: "Destination is required.",
    });
  } else if (
    !Number.isFinite(destination.lat) ||
    !Number.isFinite(destination.lng)
  ) {
    issues.push({
      field: "destination",
      message: "Destination location is invalid.",
    });
  }

  if (pickup && destination) {
    const straight = haversineMeters(pickup, destination);
    if (straight < 80) {
      issues.push({
        field: "destination",
        message: "Destination is too close to pickup.",
      });
    }
  }

  if (stops.length > MAX_STOPS) {
    issues.push({
      field: "stops",
      message: `Maximum ${MAX_STOPS} stops allowed.`,
    });
  }

  const anchors: MapPlace[] = [];
  if (pickup) anchors.push(pickup);
  if (destination) anchors.push(destination);

  stops.forEach((stop, idx) => {
    const others = [
      ...anchors,
      ...stops.filter((_, i) => i !== idx),
    ];
    if (isNearDuplicate(stop, others, DUPLICATE_STOP_METERS)) {
      issues.push({
        field: `stops.${idx}`,
        message: `Stop ${idx + 1} is too close to another point.`,
      });
    }
  });

  if (route && route.distanceMeters < MIN_ROUTE_METERS) {
    issues.push({
      field: "route",
      message: "Route is too short for a shared ride.",
    });
  }

  if (requireDetails) {
    if (details.seatsAvailable < 1 || details.seatsAvailable > 6) {
      issues.push({
        field: "seatsAvailable",
        message: "Seats must be between 1 and 6.",
      });
    }
    if (!details.departureAt) {
      issues.push({
        field: "departureAt",
        message: "Departure time is required.",
      });
    } else {
      const when = new Date(details.departureAt).getTime();
      if (Number.isNaN(when) || when < Date.now() - 60_000) {
        issues.push({
          field: "departureAt",
          message: "Choose a future departure time.",
        });
      }
    }
    if (details.pricePkr != null && details.pricePkr < 0) {
      issues.push({ field: "pricePkr", message: "Price cannot be negative." });
    }
  }

  return issues;
}
