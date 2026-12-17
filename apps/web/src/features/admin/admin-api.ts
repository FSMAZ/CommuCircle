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
  review?: "all" | "not_required" | "pending" | "approved" | "rejected";
  search?: string;
  page?: number;
  pageSize?: number;
}) {
  const query = new URLSearchParams();
  if (params.role && params.role !== "all") {
    query.set("role", params.role);
  }
  if (params.review && params.review !== "all") {
    query.set("review", params.review);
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

export type AdminVehicle = {
  id?: string;
  brand?: string;
  model?: string;
  color?: string;
  vehicleType?: string;
  seatsAvailable?: number;
  registrationNumber?: string;
  photos?: string[];
};

export type AdminUserDetail = {
  accountId: string;
  email: string;
  phoneE164: string | null;
  phoneVerified: boolean;
  emailVerified: boolean;
  displayName: string;
  avatarUrl: string | null;
  hasVehicle: boolean | null;
  nic: string | null;
  reviewStatus: string;
  reviewNote: string | null;
  reviewedAt: string | null;
  homeArea: string | null;
  workArea: string | null;
  driverData: {
    vehicles?: AdminVehicle[];
    brand?: string;
    model?: string;
    color?: string;
    vehicleType?: string;
    seatsAvailable?: number;
    registrationNumber?: string;
  } | null;
  routes: Array<{
    id: string;
    name: string | null;
    from: string | null;
    to: string | null;
    seatsAvailable: number | null;
  }>;
};

export function getAdminUser(accountId: string) {
  return apiRequest<AdminUserDetail>(`/v1/admin/users/${accountId}`);
}

export function reviewAdminCaptain(
  accountId: string,
  status: "approved" | "rejected",
  note?: string,
) {
  return apiRequest<{
    accountId: string;
    displayName: string;
    reviewStatus: string;
    reviewNote: string | null;
    reviewedAt: string | null;
    message: string;
  }>(`/v1/admin/users/${accountId}/review`, {
    method: "PATCH",
    body: { status, note: note?.trim() || undefined },
  });
}

/** Permanently remove a member account (and all their data) from the database. */
export function deleteAdminUser(accountId: string) {
  return apiRequest<{ deleted: boolean; accountId: string; message: string }>(
    `/v1/admin/users/${accountId}`,
    { method: "DELETE" },
  );
}

export type AdminCareerApplication = {
  id: string;
  referenceNumber: string;
  fullName: string;
  email: string;
  phone: string;
  portfolioUrl: string | null;
  linkedinUrl: string | null;
  experience: string | null;
  coverLetter: string | null;
  status: string;
  emailStatus: string;
  emailAttempts: number;
  emailError: string | null;
  cvOriginalName: string;
  createdAt: string;
  updatedAt: string;
  job: {
    id: string;
    slug: string;
    title: string;
    company: string;
    department: string;
  };
};

export function listAdminCareerApplications(params: {
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.page) query.set("page", String(params.page));
  if (params.pageSize) query.set("pageSize", String(params.pageSize));
  const suffix = query.toString();
  return apiRequest<{
    total: number;
    page: number;
    pageSize: number;
    applications: AdminCareerApplication[];
  }>(`/v1/admin/careers/applications${suffix ? `?${suffix}` : ""}`);
}

export function patchAdminCareerApplicationStatus(id: string, status: string) {
  return apiRequest<{
    application: { id: string; referenceNumber: string; status: string };
  }>(`/v1/admin/careers/applications/${id}/status`, {
    method: "PATCH",
    body: { status },
  });
}

export function retryAdminCareerHrEmail(id: string) {
  return apiRequest<{ application: AdminCareerApplication }>(
    `/v1/admin/careers/applications/${id}/retry-email`,
    { method: "POST" },
  );
}

export function adminCareerCvUrl(id: string) {
  return `/v1/admin/careers/applications/${id}/cv`;
}
