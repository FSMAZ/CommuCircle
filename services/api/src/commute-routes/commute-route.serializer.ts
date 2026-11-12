import type {
  CommuteRoute,
  DailyRoute,
  RiderSavedRoute,
  RouteOwnerRole,
  RouteStop,
} from "@prisma/client";

export type CommuteRouteBundle = CommuteRoute & {
  dailyRoute:
    | (DailyRoute & {
        stops: RouteStop[];
      })
    | null;
  riderSavedRoute: RiderSavedRoute | null;
};

export function serializeCommuteRoute(route: CommuteRouteBundle) {
  const base = {
    id: route.id,
    ownerRole: route.ownerRole,
    status: route.status,
    createdAt: route.createdAt.toISOString(),
    updatedAt: route.updatedAt.toISOString(),
  };

  if (route.ownerRole === "DRIVER" && route.dailyRoute) {
    const daily = route.dailyRoute;
    return {
      ...base,
      variant: "daily" as const,
      variantId: daily.id,
      name: daily.name,
      home: {
        address: daily.homeAddress,
        lat: daily.homeLat,
        lng: daily.homeLng,
        placeId: daily.homePlaceId,
      },
      destination: {
        address: daily.destAddress,
        lat: daily.destLat,
        lng: daily.destLng,
        placeId: daily.destPlaceId,
      },
      seatsAvailable: daily.seatsAvailable,
      routeKind: daily.routeKind,
      scheduleMode: daily.scheduleMode,
      scheduleDays: daily.scheduleDays,
      stopCount: daily.stops.length,
    };
  }

  if (route.ownerRole === "RIDER" && route.riderSavedRoute) {
    const saved = route.riderSavedRoute;
    return {
      ...base,
      variant: "saved" as const,
      variantId: saved.id,
      name: saved.name,
      home: {
        address: saved.homeAddress,
        lat: saved.homeLat,
        lng: saved.homeLng,
      },
      destination: {
        address: saved.destAddress,
        lat: saved.destLat,
        lng: saved.destLng,
      },
    };
  }

  return {
    ...base,
    variant: "unknown" as const,
    variantId: null,
  };
}
