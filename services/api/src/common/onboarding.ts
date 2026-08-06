import type { Account, OnboardingState, Profile } from "@prisma/client";

export type NextStep =
  | "verify_email"
  | "verify_phone"
  | "accept_consents"
  | "product_onboarding"
  | "driver_setup"
  | "rider_setup"
  | "none";

export const REQUIRED_CONSENTS = [
  { code: "terms", version: "v1" },
  { code: "privacy", version: "v1" },
] as const;

export function toMeResponse(
  account: Account,
  profile: Profile,
  acceptedConsentKeys: Set<string>,
) {
  const emailVerified = Boolean(account.emailVerifiedAt);
  const phoneVerified = Boolean(account.phoneVerifiedAt);
  const consentsOk = REQUIRED_CONSENTS.every((c) =>
    acceptedConsentKeys.has(`${c.code}:${c.version}`),
  );
  const setupDone = Boolean(profile.setupCompletedAt);
  const driverSetupDone = Boolean(profile.driverSetupCompletedAt);
  const riderSetupDone = Boolean(profile.riderSetupCompletedAt);
  const detailsSetupDone = Boolean(profile.detailsSetupCompletedAt);
  const reviewStatus = profile.reviewStatus ?? "not_required";
  const driverApproved =
    profile.hasVehicle !== true || reviewStatus === "approved";
  // Vehicle/NIC/verify live in post-dashboard details setup, not a blocking gate.
  const needsDriverSetup = false;
  const needsRiderSetup = false;

  let nextStep: NextStep = "none";
  // Email OTP is optional during signup; full verify happens in details setup.
  if (!consentsOk) {
    nextStep = "accept_consents";
  } else if (!setupDone) {
    nextStep = "product_onboarding";
  } else if (needsDriverSetup) {
    nextStep = "driver_setup";
  } else if (needsRiderSetup) {
    nextStep = "rider_setup";
  }

  return {
    id: account.id,
    email: account.email,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl ?? null,
    phoneE164: account.phoneE164,
    emailVerified,
    phoneVerified,
    role: account.role ?? "user",
    onboardingState: account.onboardingState as OnboardingState,
    nextStep,
    requiredConsents: REQUIRED_CONSENTS.map((c) => ({
      code: c.code,
      version: c.version,
    })),
    setupStep: profile.setupStep,
    setupCompleted: setupDone,
    hasVehicle: profile.hasVehicle,
    driverSetupCompleted: driverSetupDone || detailsSetupDone,
    riderSetupCompleted: riderSetupDone || (profile.hasVehicle === false && setupDone),
    detailsSetupCompleted: detailsSetupDone,
    nic: profile.nic ?? null,
    reviewStatus,
    reviewNote: profile.reviewNote ?? null,
    driverApproved,
  };
}
