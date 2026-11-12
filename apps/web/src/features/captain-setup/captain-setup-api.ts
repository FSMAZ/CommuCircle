import { apiRequest } from "@/services/api/client";
import type { MeResponse } from "@/types/api";
import type {
  CaptainProfileExtras,
  DriverVehicle,
} from "@/features/onboarding/types";

export { uploadSetupImage } from "@/features/details-setup/details-setup-api";

export type CaptainSetupState = {
  accountId: string;
  displayName: string;
  isCaptain: boolean;
  inProgress: boolean;
  step: string;
  completed: boolean;
  readyToSubmit: boolean;
  validationError: string | null;
  nic: string | null;
  avatarUrl: string | null;
  phoneE164: string | null;
  vehicles: DriverVehicle[];
  captainProfile?: CaptainProfileExtras | null;
  reviewStatus: string;
  hasVehicle: boolean | null;
};

export function fetchCaptainSetup() {
  return apiRequest<CaptainSetupState>("/v1/me/captain-setup");
}

export function startCaptainSetup() {
  return apiRequest<CaptainSetupState>("/v1/me/captain-setup/start", {
    method: "POST",
  });
}

export function patchCaptainSetup(body: {
  step?: string;
  nic?: string;
  avatarUrl?: string | null;
  vehicles?: DriverVehicle[];
  drivingLicenseNumber?: string;
  drivingLicensePhotoUrl?: string | null;
  experienceYears?: number | null;
  linkedInUrl?: string | null;
  instagramUrl?: string | null;
  twitterUrl?: string | null;
  bankAccountName?: string | null;
  bankName?: string | null;
  iban?: string | null;
  easypaisa?: string | null;
  jazzcash?: string | null;
}) {
  return apiRequest<CaptainSetupState>("/v1/me/captain-setup", {
    method: "PATCH",
    body,
  });
}

export function completeCaptainSetup() {
  return apiRequest<MeResponse>("/v1/me/captain-setup/complete", {
    method: "POST",
  });
}

/** Captain submitted registration (may still be pending admin review). */
export function isCaptainRegistrationSubmitted(state: CaptainSetupState): boolean {
  return state.isCaptain || state.inProgress;
}

export function isCaptainRegistrationComplete(state: CaptainSetupState): boolean {
  return state.isCaptain && state.completed;
}
