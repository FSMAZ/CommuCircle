import { apiRequest } from "@/services/api/client";
import type {
  DashboardRequest,
  DashboardTrip,
  DriverDashboard,
} from "@/features/driver-dashboard/types";

export function fetchDriverDashboard() {
  return apiRequest<DriverDashboard>("/v1/me/driver/dashboard");
}

export function startTrip(dailyRouteId: string) {
  return apiRequest<DashboardTrip>("/v1/me/driver/trips/start", {
    method: "POST",
    body: { dailyRouteId },
  });
}

export function pauseTrip(tripId: string) {
  return apiRequest<DashboardTrip>(`/v1/me/driver/trips/${tripId}/pause`, {
    method: "POST",
  });
}

export function resumeTrip(tripId: string) {
  return apiRequest<DashboardTrip>(`/v1/me/driver/trips/${tripId}/resume`, {
    method: "POST",
  });
}

export function finishTrip(tripId: string) {
  return apiRequest<DashboardTrip>(`/v1/me/driver/trips/${tripId}/finish`, {
    method: "POST",
  });
}

export function acceptRideRequest(requestId: string) {
  return apiRequest<DashboardRequest>(
    `/v1/me/driver/ride-requests/${requestId}/accept`,
    { method: "PATCH" },
  );
}

export function declineRideRequest(requestId: string) {
  return apiRequest<DashboardRequest>(
    `/v1/me/driver/ride-requests/${requestId}/decline`,
    { method: "PATCH" },
  );
}

export function createRiderReview(input: {
  rideRequestId: string;
  rating: number;
  body?: string;
}) {
  return apiRequest<{
    id: string;
    rating: number;
    body: string | null;
  }>("/v1/me/driver/reviews", {
    method: "POST",
    body: input,
  });
}

export function fetchTripHistory() {
  return apiRequest<{
    items: Array<DashboardTrip & { route: import("./types").DashboardRoute }>;
  }>("/v1/me/driver/trips/history");
}

export function markDriverNotificationRead(id: string) {
  return apiRequest<{ id: string; readAt: string | null }>(
    `/v1/me/driver/notifications/${id}/read`,
    { method: "PATCH" },
  );
}
