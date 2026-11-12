import { apiRequest } from "@/services/api/client";

export type DriveRouteResult = {
  encodedPolyline: string;
  distanceMeters: number;
  durationSeconds: number;
  provider: "osrm" | "fallback";
};

export function calculateDrivingRoute(
  waypoints: Array<{ lat: number; lng: number }>,
) {
  return apiRequest<DriveRouteResult>("/v1/me/routing/drive", {
    method: "POST",
    body: { waypoints },
  });
}

export function snapPointToRoad(point: { lat: number; lng: number }) {
  return apiRequest<{ point: { lat: number; lng: number }; snapped: boolean }>(
    "/v1/me/routing/snap",
    {
      method: "POST",
      body: { point },
    },
  );
}
