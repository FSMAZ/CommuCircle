import { apiRequest } from "@/services/api/client";
import type {
  AdminRegistrationsResponse,
  AdminRoleFilter,
  AdminStatsResponse,
} from "@/types/admin";

export function getAdminStats() {
  return apiRequest<AdminStatsResponse>("/v1/admin/stats");
}

export function listAdminRegistrations(params: {
  role?: AdminRoleFilter;
  search?: string;
  page?: number;
  pageSize?: number;
}) {
  const query = new URLSearchParams();
  if (params.role && params.role !== "all") {
    query.set("role", params.role);
  }
  if (params.search?.trim()) {
    query.set("search", params.search.trim());
  }
  if (params.page) {
    query.set("page", String(params.page));
  }
  if (params.pageSize) {
    query.set("pageSize", String(params.pageSize));
  }
  const suffix = query.toString();
  return apiRequest<AdminRegistrationsResponse>(
    `/v1/admin/users${suffix ? `?${suffix}` : ""}`,
  );
}

/** Permanently remove a member account (and all their data) from the database. */
export function deleteAdminUser(accountId: string) {
  return apiRequest<{ deleted: boolean; accountId: string; message: string }>(
    `/v1/admin/users/${accountId}`,
    { method: "DELETE" },
  );
}
