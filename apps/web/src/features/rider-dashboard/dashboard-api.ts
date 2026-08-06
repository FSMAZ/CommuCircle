import { apiRequest } from "@/services/api/client";
import type {
  RiderDashboard,
  RiderPlace,
  RiderSavedRoute,
} from "@/features/rider-dashboard/types";

export function fetchRiderDashboard() {
  return apiRequest<RiderDashboard>("/v1/me/rider/dashboard");
}

export function saveRiderRoute(body: {
  name?: string | null;
  home: RiderPlace;
  destination: RiderPlace;
}) {
  return apiRequest<RiderSavedRoute>("/v1/me/rider/saved-routes", {
    method: "POST",
    body,
  });
}

export function deleteSavedRoute(id: string) {
  return apiRequest<{ message: string }>(`/v1/me/rider/saved-routes/${id}`, {
    method: "DELETE",
  });
}

export function addFavoriteDriver(driverAccountId: string) {
  return apiRequest<{ message: string }>("/v1/me/rider/favorites", {
    method: "POST",
    body: { driverAccountId },
  });
}

export function removeFavoriteDriver(driverAccountId: string) {
  return apiRequest<{ message: string }>(
    `/v1/me/rider/favorites/${driverAccountId}`,
    { method: "DELETE" },
  );
}

export function markNotificationRead(id: string) {
  return apiRequest<{ id: string; read: boolean }>(
    `/v1/me/rider/notifications/${id}/read`,
    { method: "PATCH" },
  );
}

export function markAllNotificationsRead() {
  return apiRequest<{ message: string }>("/v1/me/rider/notifications/read-all", {
    method: "POST",
  });
}
