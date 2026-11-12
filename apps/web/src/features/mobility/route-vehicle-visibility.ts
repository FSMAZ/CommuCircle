/**
 * Live map rule, the same idea as Careem and Bykea.
 * Each route has one vehicle: the driver's.
 * The driver sees it. A rider who has joined that ride sees it.
 * No other vehicle is drawn on the map.
 */

export type RouteVehicleView = "driver" | "rider" | "hidden";

export function routeVehicleView(input: {
  viewerId: string;
  driverId: string;
  acceptedRiderIds: readonly string[];
}): RouteVehicleView {
  if (input.viewerId && input.viewerId === input.driverId) return "driver";
  if (input.acceptedRiderIds.includes(input.viewerId)) return "rider";
  return "hidden";
}

export function canSeeRouteVehicle(input: {
  viewerId: string;
  driverId: string;
  acceptedRiderIds: readonly string[];
}): boolean {
  return routeVehicleView(input) !== "hidden";
}
