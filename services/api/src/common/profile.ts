import type { Account, Profile } from "@prisma/client";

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

export type CommutePrefsIdentity = {
  employerName?: string | null;
  designation?: string | null;
  gender?: string | null;
};

export function readCommutePrefsIdentity(
  commutePrefs: unknown,
): CommutePrefsIdentity {
  const prefs = (commutePrefs ?? {}) as Record<string, unknown>;
  return {
    employerName:
      typeof prefs.employerName === "string" ? prefs.employerName : null,
    designation:
      typeof prefs.designation === "string" ? prefs.designation : null,
    gender: typeof prefs.gender === "string" ? prefs.gender : null,
  };
}

export function hasBasicIdentity(
  profile: Pick<Profile, "displayName">,
  account: Pick<Account, "phoneE164">,
): boolean {
  return (
    profile.displayName.trim().length >= 2 &&
    Boolean(account.phoneE164?.trim())
  );
}

export function computeProfileCompletion(
  profile: Profile,
  account: Pick<Account, "phoneE164">,
): ProfileCompletion {
  const identity = readCommutePrefsIdentity(profile.commutePrefs);
  const setupCompleted = Boolean(profile.setupCompletedAt);
  const basicReady = hasBasicIdentity(profile, account);
  const identityMarked = Boolean(profile.identityCompletedAt);
  const nicOnFile = (profile.nic?.trim().length ?? 0) >= 5;
  const avatarOnFile = Boolean(profile.avatarUrl?.trim());
  const employerOnFile = Boolean(identity.employerName?.trim());
  const designationOnFile = Boolean(identity.designation?.trim());

  const identityCompleted =
    identityMarked || setupCompleted || (basicReady && Boolean(profile.persona));

  const suggestedNext: string[] = [];
  if (!nicOnFile) suggestedNext.push("nic");
  if (!avatarOnFile) suggestedNext.push("avatar");
  if (!employerOnFile) suggestedNext.push("employer");
  if (!designationOnFile) suggestedNext.push("designation");
  if (!profile.homeArea?.trim() || !profile.workArea?.trim()) {
    suggestedNext.push("commute_areas");
  }

  let phase: ProfilePhase = "basic";
  if (identityCompleted) phase = "identity";
  if (identityCompleted && (profile.homeArea || profile.workArea)) {
    phase = "commute";
  }
  if (setupCompleted) phase = "details";
  if (
    setupCompleted &&
    nicOnFile &&
    avatarOnFile &&
    employerOnFile &&
    (profile.hasVehicle !== true || Boolean(profile.detailsSetupCompletedAt))
  ) {
    phase = "complete";
  }

  return {
    phase,
    identityCompleted,
    setupCompleted,
    nicOnFile,
    avatarOnFile,
    employerOnFile,
    designationOnFile,
    suggestedNext,
  };
}

export function maybeMarkIdentityComplete(
  profile: Profile,
  account: Pick<Account, "phoneE164">,
): Date | undefined {
  if (profile.identityCompletedAt) return undefined;
  if (!hasBasicIdentity(profile, account)) return undefined;
  return new Date();
}

export function maybeMarkNicSubmitted(
  profile: Pick<Profile, "nic" | "nicSubmittedAt">,
  nextNic: string | undefined,
): Date | undefined {
  if (!nextNic || nextNic.trim().length < 5) return undefined;
  if (profile.nic?.trim() === nextNic.trim() && profile.nicSubmittedAt) {
    return undefined;
  }
  return new Date();
}

export function serializeUnifiedProfile(
  account: Account,
  profile: Profile,
) {
  const identity = readCommutePrefsIdentity(profile.commutePrefs);
  const completion = computeProfileCompletion(profile, account);

  return {
    accountId: profile.accountId,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl ?? null,
    persona: profile.persona ?? null,
    nic: profile.nic ?? null,
    nicSubmittedAt: profile.nicSubmittedAt?.toISOString() ?? null,
    identityCompletedAt: profile.identityCompletedAt?.toISOString() ?? null,
    hasVehicle: profile.hasVehicle,
    homeArea: profile.homeArea ?? null,
    workArea: profile.workArea ?? null,
    homeLat: profile.homeLat ?? null,
    homeLng: profile.homeLng ?? null,
    workLat: profile.workLat ?? null,
    workLng: profile.workLng ?? null,
    employerName: identity.employerName ?? null,
    designation: identity.designation ?? null,
    gender: identity.gender ?? null,
    phoneE164: account.phoneE164,
    phoneVerified: Boolean(account.phoneVerifiedAt),
    email: account.email,
    emailVerified: Boolean(account.emailVerifiedAt),
    commutePrefs: profile.commutePrefs,
    riderData: profile.riderData,
    driverData: profile.driverData,
    paymentPrefs: profile.paymentPrefs,
    setupCompletedAt: profile.setupCompletedAt?.toISOString() ?? null,
    detailsSetupCompletedAt:
      profile.detailsSetupCompletedAt?.toISOString() ?? null,
    reviewStatus: profile.reviewStatus,
    completion,
  };
}

/**
 * The company and role a member gave at onboarding, for the people they ride with
 * (Captain <-> Circler cards). Gender stays private.
 */
export function workIdentity(commutePrefs: unknown): { employerName: string | null; designation: string | null } {
  const id = readCommutePrefsIdentity(commutePrefs);
  return {
    employerName: id.employerName?.trim() || null,
    designation: id.designation?.trim() || null,
  };
}
