import { apiRequest } from "@/services/api/client";
import type { Persona } from "@/features/onboarding/types";

export type ProfilePhase =
  | "basic"
  | "identity"
  | "commute"
  | "details"
  | "complete";

export type ProfileCompletion = {
  phase: ProfilePhase;
  identityCompleted: boolean;
  setupCompleted: boolean;
  nicOnFile: boolean;
  avatarOnFile: boolean;
  employerOnFile: boolean;
  designationOnFile: boolean;
  suggestedNext: string[];
};

export type UnifiedProfile = {
  accountId: string;
  displayName: string;
  avatarUrl: string | null;
  persona: Persona | null;
  nic: string | null;
  nicSubmittedAt: string | null;
  identityCompletedAt: string | null;
  hasVehicle: boolean | null;
  homeArea: string | null;
  workArea: string | null;
  homeLat: number | null;
  homeLng: number | null;
  workLat: number | null;
  workLng: number | null;
  employerName: string | null;
  designation: string | null;
  gender: string | null;
  phoneE164: string | null;
  phoneVerified: boolean;
  email: string;
  emailVerified: boolean;
  commutePrefs: Record<string, unknown> | null;
  riderData: Record<string, unknown> | null;
  driverData: Record<string, unknown> | null;
  paymentPrefs: Record<string, unknown> | null;
  setupCompletedAt: string | null;
  detailsSetupCompletedAt: string | null;
  reviewStatus: string;
  completion: ProfileCompletion;
};

export type ProfilePatchBody = {
  displayName?: string;
  avatarUrl?: string;
  persona?: Persona;
  nic?: string;
  phoneE164?: string;
  homeArea?: string;
  workArea?: string;
  homeLat?: number | null;
  homeLng?: number | null;
  workLat?: number | null;
  workLng?: number | null;
  employerName?: string;
  designation?: string;
  commutePrefs?: Record<string, unknown>;
  riderData?: Record<string, unknown>;
  paymentPrefs?: Record<string, unknown>;
};

export function fetchUnifiedProfile() {
  return apiRequest<UnifiedProfile>("/v1/me/profile");
}

export function patchUnifiedProfile(body: ProfilePatchBody) {
  return apiRequest<UnifiedProfile>("/v1/me/profile", {
    method: "PATCH",
    body,
  });
}

export function suggestedNextLabel(key: string): string {
  switch (key) {
    case "nic":
      return "Add CNIC / NIC";
    case "avatar":
      return "Add profile photo";
    case "employer":
      return "Add office / company";
    case "designation":
      return "Add designation";
    case "commute_areas":
      return "Add commute areas";
    default:
      return key;
  }
}
