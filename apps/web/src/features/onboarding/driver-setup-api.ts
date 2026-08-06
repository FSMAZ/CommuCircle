import { apiRequest } from "@/services/api/client";
import type { MeResponse } from "@/types/api";

export type DriverSetupDraft = {
  step: string;
  completed: boolean;
  homeArea: string | null;
  workArea: string | null;
  vehicleType: string | null;
  brand: string | null;
  model: string | null;
  color: string | null;
  registrationNumber: string | null;
  seatsAvailable: number | null;
  defaultRoute: { from?: string; to?: string } | null;
  schedule: {
    days?: string[];
    departAfter?: string;
    departBefore?: string;
  } | null;
};

export function fetchDriverSetup() {
  return apiRequest<DriverSetupDraft>("/v1/me/driver-setup");
}

export function saveDriverSetup(body: Record<string, unknown>) {
  return apiRequest<DriverSetupDraft>("/v1/me/driver-setup", {
    method: "PATCH",
    body,
  });
}

export function completeDriverSetup() {
  return apiRequest<MeResponse>("/v1/me/driver-setup/complete", {
    method: "POST",
  });
}
