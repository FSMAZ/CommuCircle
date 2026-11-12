import { apiRequest } from "@/services/api/client";
import type {
  AuthSessionResponse,
  ChallengeIssuedResponse,
  DeviceHint,
  MeResponse,
  MessageResponse,
} from "@/types/api";

export function registerAccount(input: {
  email: string;
  password: string;
  displayName: string;
  rememberMe?: boolean;
  device?: DeviceHint;
  acceptTerms: boolean;
  acceptPrivacy: boolean;
}) {
  return apiRequest<AuthSessionResponse>("/v1/auth/register", {
    method: "POST",
    body: input,
  });
}

export function loginAccount(input: {
  email: string;
  password: string;
  rememberMe?: boolean;
  device?: DeviceHint;
}) {
  return apiRequest<AuthSessionResponse>("/v1/auth/login", {
    method: "POST",
    body: input,
  });
}

export function googleAuth(input: {
  idToken: string;
  rememberMe?: boolean;
  device?: DeviceHint;
  acceptTerms?: boolean;
  acceptPrivacy?: boolean;
}) {
  return apiRequest<AuthSessionResponse>("/v1/auth/google", {
    method: "POST",
    body: input,
  });
}

export async function logoutAccount() {
  try {
    await apiRequest<void>("/v1/auth/logout", { method: "POST" });
  } finally {
    const { clearAuthTokens } = await import("@/services/api/auth-tokens");
    clearAuthTokens();
  }
}

export function refreshSession() {
  return apiRequest<AuthSessionResponse>("/v1/auth/refresh", {
    method: "POST",
    body: {},
  });
}

export function forgotPassword(email: string) {
  return apiRequest<MessageResponse>("/v1/auth/password/forgot", {
    method: "POST",
    body: { email },
  });
}

export function resetPassword(input: {
  email: string;
  otp: string;
  newPassword: string;
}) {
  return apiRequest<void>("/v1/auth/password/reset", {
    method: "POST",
    body: input,
  });
}

export function getMe() {
  return apiRequest<MeResponse>("/v1/me");
}

export function patchMe(displayName: string) {
  return apiRequest<MeResponse>("/v1/me", {
    method: "PATCH",
    body: { displayName },
  });
}

export function requestEmailVerification() {
  return apiRequest<ChallengeIssuedResponse>("/v1/me/email/verification", {
    method: "POST",
  });
}

export function confirmEmailVerification(otp: string) {
  return apiRequest<MeResponse>("/v1/me/email/verification/confirm", {
    method: "POST",
    body: { otp },
  });
}

export function acceptConsents(
  acceptances: Array<{ code: string; version: string }>,
) {
  return apiRequest<MeResponse>("/v1/me/consents", {
    method: "POST",
    body: { acceptances },
  });
}
