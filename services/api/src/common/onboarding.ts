import type { Account, OnboardingState, Profile } from "@prisma/client";
import { getLaunchStateForAccount } from "./launch-context";
import {
  computeProfileCompletion,
  readCommutePrefsIdentity,
} from "./profile";
import {
  isWeeklyScheduleComplete,
  type CommutePrefsShape,
} from "./weekly-schedule";

export type NextStep =
  | "verify_email"
  | "verify_phone"
  | "accept_consents"
  | "product_onboarding"
  | "weekly_schedule"
  | "driver_setup"
  | "rider_setup"
  | "none";

export const REQUIRED_CONSENTS = [
  { code: "terms", version: "v1" },
  { code: "privacy", version: "v1" },
] as const;

export type NextStepInput = {
  setupCompletedAt: Date | null;
  commutePrefs: unknown;
  consentsOk: boolean;
};

/**
 * Grandfather schedule completion for users who finished product onboarding
 * before the dedicated weekly-schedule flow stored nested completedAt.
 */
export function isScheduleCompleteForRouting(
  profile: Pick<Profile, "setupCompletedAt" | "commutePrefs">,
): boolean {
  if (isWeeklyScheduleComplete(profile.commutePrefs)) return true;
  if (!profile.setupCompletedAt) return false;

  const prefs = (profile.commutePrefs ?? {}) as CommutePrefsShape;
  if (Array.isArray(prefs.days) && prefs.days.length > 0) {
    return Boolean(prefs.leaveAfter || prefs.leaveBefore || prefs.weeklySchedule);
  }

  return false;
}

/**
 * Resolve the next onboarding step for routing.
 * Email/phone verification are intentionally not gates here.
 */
export function computeNextStep(input: NextStepInput): NextStep {
  const setupDone = Boolean(input.setupCompletedAt);
  const scheduleDone = isScheduleCompleteForRouting({
    setupCompletedAt: input.setupCompletedAt,
    commutePrefs: input.commutePrefs as Profile["commutePrefs"],
  });

  // Vehicle/NIC/verify live in post-dashboard details setup, not a blocking gate.
  const needsDriverSetup = false;
  const needsRiderSetup = false;

  if (!setupDone) {
    return "product_onboarding";
  }
  if (!input.consentsOk) {
    return "accept_consents";
  }
  if (!scheduleDone) {
    return "weekly_schedule";
  }
  if (needsDriverSetup) {
    return "driver_setup";
  }
  if (needsRiderSetup) {
    return "rider_setup";
  }
  return "none";
}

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
  const scheduleDone = isScheduleCompleteForRouting(profile);
  const driverApproved =
    profile.hasVehicle !== true || reviewStatus === "approved";
  const nextStep = computeNextStep({
    setupCompletedAt: profile.setupCompletedAt,
    commutePrefs: profile.commutePrefs,
    consentsOk,
  });
  const profileIdentity = readCommutePrefsIdentity(profile.commutePrefs);
  const profileCompletion = computeProfileCompletion(profile, account);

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
    consentsAccepted: consentsOk,
    requiredConsents: REQUIRED_CONSENTS.map((c) => ({
      code: c.code,
      version: c.version,
    })),
    setupStep: profile.setupStep,
    setupCompleted: setupDone,
    weeklyScheduleCompleted: scheduleDone,
    hasVehicle: profile.hasVehicle,
    driverSetupCompleted: driverSetupDone || detailsSetupDone,
    riderSetupCompleted:
      riderSetupDone || (profile.hasVehicle === false && setupDone),
    detailsSetupCompleted: detailsSetupDone,
    nic: profile.nic ?? null,
    persona: profile.persona ?? null,
    employerName: profileIdentity.employerName ?? null,
    designation: profileIdentity.designation ?? null,
    identityCompleted: profileCompletion.identityCompleted,
    profilePhase: profileCompletion.phase,
    profileCompletion,
    reviewStatus,
    reviewNote: profile.reviewNote ?? null,
    driverApproved,
    launch: getLaunchStateForAccount(account),
  };
}
