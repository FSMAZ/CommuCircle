import { apiRequest } from "@/services/api/client";
import type {
  DiscoveryHints,
  DiscoveryPlace,
  DiscoverySearchResponse,
  RideRequest,
} from "@/features/discovery/types";

export type PopularArea = {
  id: string;
  name: string;
  cityName: string | null;
  lat: number;
  lng: number;
  useCount: number;
};

export function fetchDiscoveryBootstrap() {
  return apiRequest<{
    hints: DiscoveryHints;
    openRequestCount: number;
    popularAreas?: PopularArea[];
  }>("/v1/me/discovery");
}

export function searchDiscovery(body: {
  home: DiscoveryPlace;
  destination: DiscoveryPlace;
  radiusMeters?: number;
}) {
  return apiRequest<DiscoverySearchResponse>("/v1/me/discovery/search", {
    method: "POST",
    body,
  });
}

export function createRideRequest(body: {
  dailyRouteId: string;
  stopId?: string | null;
  home: DiscoveryPlace;
  destination: DiscoveryPlace;
  walkMeters: number;
  walkMinutes: number;
  note?: string | null;
}) {
  return apiRequest<RideRequest>("/v1/me/ride-requests", {
    method: "POST",
    body,
  });
}

export function listRideRequests() {
  return apiRequest<{ items: RideRequest[] }>("/v1/me/ride-requests");
}

export function getRideRequest(id: string) {
  return apiRequest<RideRequest>(`/v1/me/ride-requests/${id}`);
}

export function cancelRideRequest(id: string) {
  return apiRequest<RideRequest>(`/v1/me/ride-requests/${id}/cancel`, {
    method: "PATCH",
  });
}
