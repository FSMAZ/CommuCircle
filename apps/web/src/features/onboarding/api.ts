import { apiRequest } from "@/services/api/client";
import type { ChallengeIssuedResponse, MeResponse } from "@/types/api";
import type { OnboardingDraft } from "./types";

export function fetchOnboardingDraft() {
  return apiRequest<OnboardingDraft>("/v1/me/onboarding");
}

export function saveOnboardingDraft(body: Record<string, unknown>) {
  return apiRequest<OnboardingDraft>("/v1/me/onboarding", {
    method: "PATCH",
    body,
  });
}

export function completeOnboarding() {
  return apiRequest<MeResponse>("/v1/me/onboarding/complete", {
    method: "POST",
  });
}

export function requestPhoneVerification(phoneE164: string) {
  return apiRequest<ChallengeIssuedResponse>("/v1/me/phone/verification", {
    method: "POST",
    body: { phoneE164 },
  });
}

export function confirmPhoneVerification(otp: string) {
  return apiRequest<MeResponse>("/v1/me/phone/verification/confirm", {
    method: "POST",
    body: { otp },
  });
}
