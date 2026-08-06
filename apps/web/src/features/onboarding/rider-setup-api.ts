import { apiRequest } from "@/services/api/client";
import type { MeResponse } from "@/types/api";

export type RiderSetupDraft = {
  step: string;
  completed: boolean;
  displayName: string;
  homeArea: string | null;
  workArea: string | null;
  commuteRoute: { from?: string; to?: string } | null;
  pickupArea: string;
  dropoffArea: string;
  travelTime: { departAfter?: string; departBefore?: string } | null;
  preferences: {
    preferQuiet?: boolean;
    womenPreferred?: boolean;
    flexiblePickup?: boolean;
    maxWalkMinutes?: number;
  } | null;
};

export type SuggestedRide = {
  id: string;
  driverName: string;
  vehicle: string;
  vehicleType: string;
  seats: number;
  from: string;
  to: string;
  window: string;
  matchScore: number;
  tags: string[];
  why: string;
  preview?: boolean;
};

export type SuggestedRidesResponse = {
  headline: string;
  subtitle: string;
  route: { from: string; to: string; after: string; before: string };
  items: SuggestedRide[];
};

export function fetchRiderSetup() {
  return apiRequest<RiderSetupDraft>("/v1/me/rider-setup");
}

export function saveRiderSetup(body: Record<string, unknown>) {
  return apiRequest<RiderSetupDraft>("/v1/me/rider-setup", {
    method: "PATCH",
    body,
  });
}

export function completeRiderSetup() {
  return apiRequest<MeResponse>("/v1/me/rider-setup/complete", {
    method: "POST",
  });
}

export function fetchSuggestedRides() {
  return apiRequest<SuggestedRidesResponse>("/v1/me/suggested-rides");
}
