/** Constitution API error envelope. */
export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    request_id: string;
  };
};

export type HealthResponse = {
  status: "ok";
  service: string;
  timestamp: string;
  requestId?: string;
};

export type NextStep =
  | "verify_email"
  | "verify_phone"
  | "accept_consents"
  | "product_onboarding"
  | "weekly_schedule"
  | "driver_setup"
  | "rider_setup"
  | "none";

export type OnboardingState =
  | "started"
  | "email_verified"
  | "phone_verified"
  | "completed";

export type LaunchMode = "pre_launch" | "launched";

import type { LaunchState } from "@/config/launch";

export type { LaunchState };

export type MeResponse = {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string | null;
  phoneE164: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  role?: "user" | "admin";
  onboardingState: OnboardingState;
  nextStep: NextStep;
  consentsAccepted?: boolean;
  requiredConsents?: Array<{ code: string; version: string }>;
  hasVehicle?: boolean | null;
  setupCompleted?: boolean;
  weeklyScheduleCompleted?: boolean;
  driverSetupCompleted?: boolean;
  riderSetupCompleted?: boolean;
  detailsSetupCompleted?: boolean;
  nic?: string | null;
  reviewStatus?: "not_required" | "pending" | "approved" | "rejected";
  reviewNote?: string | null;
  driverApproved?: boolean;
  launch?: LaunchState;
  persona?: string | null;
  employerName?: string | null;
  designation?: string | null;
  identityCompleted?: boolean;
  profilePhase?: "basic" | "identity" | "commute" | "details" | "complete";
  profileCompletion?: {
    phase: "basic" | "identity" | "commute" | "details" | "complete";
    identityCompleted: boolean;
    setupCompleted: boolean;
    nicOnFile: boolean;
    avatarOnFile: boolean;
    employerOnFile: boolean;
    designationOnFile: boolean;
    suggestedNext: string[];
  };
};

export type AuthSessionResponse = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: "Bearer";
  me: MeResponse;
};

export type ChallengeIssuedResponse = {
  destinationMasked: string;
  expiresIn: number;
  resendAvailableIn: number;
  /** Present only in local/dev when SMS/email is not actually delivered. */
  devCode?: string;
  delivery?: "dev" | "live";
  hint?: string;
};

export type MessageResponse = {
  message: string;
};

export type DeviceHint = {
  fingerprint?: string;
  label?: string;
  userAgent?: string;
};
