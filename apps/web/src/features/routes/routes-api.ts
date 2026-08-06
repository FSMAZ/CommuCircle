import { apiRequest } from "@/services/api/client";
import type {
  DailyRoute,
  DailyRoutesListResponse,
  UpsertDailyRouteBody,
} from "@/features/routes/types";

export function listDailyRoutes() {
  return apiRequest<DailyRoutesListResponse>("/v1/me/daily-routes");
}

export function getDailyRoute(id: string) {
  return apiRequest<DailyRoute>(`/v1/me/daily-routes/${id}`);
}

export function createDailyRoute(body: UpsertDailyRouteBody) {
  return apiRequest<DailyRoute>("/v1/me/daily-routes", {
    method: "POST",
    body,
  });
}

export function updateDailyRoute(id: string, body: UpsertDailyRouteBody) {
  return apiRequest<DailyRoute>(`/v1/me/daily-routes/${id}`, {
    method: "PATCH",
    body,
  });
}

export function archiveDailyRoute(id: string) {
  return apiRequest<{ message: string }>(`/v1/me/daily-routes/${id}`, {
    method: "DELETE",
  });
}
