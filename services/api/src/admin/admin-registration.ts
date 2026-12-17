import type { Account, OnboardingState, Profile } from "@prisma/client";
import type { DailyRoute, RiderSavedRoute, RouteOwnerRole } from "@prisma/client";
import { toMeResponse } from "../common/onboarding";
import {
  isWeeklyScheduleComplete,
  normalizeWeeklySchedule,
  type WeeklyDayEntry,
} from "../common/weekly-schedule";

export type AdminRegistrationRouteSummary = {
  count: number;
  primary: {
    commuteRouteId: string;
    ownerRole: RouteOwnerRole;
    from: string;
    to: string;
    label: string | null;
  } | null;
};

export type AdminRegistrationUser = {
  accountId: string;
  displayName: string;
  email: string;
  phoneE164: string | null;
  role: "driver" | "rider" | "unset";
  roleLabel: "Captain" | "Circler" | "Unset";
  accountStatus: {
    code: "email_pending" | "onboarding" | "schedule_pending" | "ready";
    label: string;
    onboardingState: OnboardingState;
    nextStep: string;
  };
  onboardingCompleted: boolean;
  weeklyScheduleCompleted: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  consentsAccepted: boolean;
  reviewStatus: string;
  registeredAt: string;
  homeArea: string | null;
  workArea: string | null;
  persona: string | null;
  gender: string | null;
  companyAsCaptain: string | null;
  companyAsCircler: string | null;
  weeklyDays: string[];
  weeklySchedule: Array<{
    day: string;
    enabled: boolean;
    departureTime: string;
    returnTime: string | null;
  }>;
  leaveAfter: string | null;
  leaveBefore: string | null;
  corridorStops: string[];
  paymentPrefs: {
    cash?: boolean;
    easypaisa?: string | null;
    jazzcash?: string | null;
  } | null;
  vehicles: AdminVehicleSummary[];
  routes: AdminRegistrationRouteSummary;
};

function memberRole(hasVehicle: boolean | null): AdminRegistrationUser["role"] {
  if (hasVehicle === true) return "driver";
  if (hasVehicle === false) return "rider";
  return "unset";
}

function roleLabel(
  role: AdminRegistrationUser["role"],
): AdminRegistrationUser["roleLabel"] {
  if (role === "driver") return "Captain";
  if (role === "rider") return "Circler";
  return "Unset";
}

function accountStatus(
  nextStep: string,
  onboardingState: OnboardingState,
): AdminRegistrationUser["accountStatus"] {
  if (nextStep === "accept_consents" || nextStep === "product_onboarding") {
    return {
      code: "onboarding",
      label: "Onboarding in progress",
      onboardingState,
      nextStep,
    };
  }
  if (nextStep === "weekly_schedule") {
    return {
      code: "schedule_pending",
      label: "Schedule pending",
      onboardingState,
      nextStep,
    };
  }
  if (nextStep !== "none") {
    return {
      code: "onboarding",
      label: "Onboarding in progress",
      onboardingState,
      nextStep,
    };
  }
  return {
    code: "ready",
    label: "Ready",
    onboardingState,
    nextStep,
  };
}

export type AdminVehicleSummary = {
  label: string;
  registrationNumber: string | null;
  photoCount: number;
  vehicleType: string | null;
};

function vehicleSummaries(driverData: unknown): AdminVehicleSummary[] {
  const data = asRecord(driverData);
  if (!data) return [];
  const raw = data.vehicles;
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.flatMap((item) => {
      const row = asRecord(item);
      if (!row) return [];
      const label =
        [asString(row.color), asString(row.brand), asString(row.model)]
          .filter(Boolean)
          .join(" ") || "Car";
      return [
        {
          label,
          registrationNumber: asString(row.registrationNumber),
          photoCount: Array.isArray(row.photos) ? row.photos.length : 0,
          vehicleType: asString(row.vehicleType),
        },
      ];
    });
  }
  const brand = asString(data.brand);
  const model = asString(data.model);
  const plate = asString(data.registrationNumber);
  if (!brand && !model && !plate) return [];
  return [
    {
      label: [brand, model].filter(Boolean).join(" ") || "Car",
      registrationNumber: plate,
      photoCount: Array.isArray(data.photos) ? data.photos.length : 0,
      vehicleType: asString(data.vehicleType),
    },
  ];
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function asString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function paymentSummary(
  prefs: unknown,
): AdminRegistrationUser["paymentPrefs"] {
  const row = asRecord(prefs);
  if (!row) return null;
  const method = asString(row.method)?.toLowerCase();
  const easypaisa = asString(row.easypaisa) ?? asString(row.easyPaisa);
  const jazzcash = asString(row.jazzcash) ?? asString(row.jazzCash);
  return {
    cash:
      method === "cash" ||
      row.cash === true ||
      row.cash === "true" ||
      (!method && !easypaisa && !jazzcash),
    easypaisa,
    jazzcash,
  };
}

function corridorStopsFromPrefs(prefs: Record<string, unknown> | null): string[] {
  if (!prefs) return [];
  const raw = prefs.stops ?? prefs.corridorStops ?? prefs.routeStops;
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (typeof item === "string") return item.trim();
      const row = asRecord(item);
      return (
        asString(row?.address) ||
        asString(row?.name) ||
        asString(row?.label) ||
        ""
      );
    })
    .filter(Boolean);
}

function weeklyDaysSummary(days: WeeklyDayEntry[]): string[] {
  return days.filter((d) => d.enabled).map((d) => d.day);
}

function routeEndpoints(
  daily: Pick<DailyRoute, "homeAddress" | "destAddress" | "name"> | null,
  saved: Pick<
    RiderSavedRoute,
    "homeAddress" | "destAddress" | "name"
  > | null,
) {
  if (daily) {
    return {
      from: daily.homeAddress,
      to: daily.destAddress,
      label: daily.name,
    };
  }
  if (saved) {
    return {
      from: saved.homeAddress,
      to: saved.destAddress,
      label: saved.name,
    };
  }
  return null;
}

export function serializeAdminRegistrationUser(input: {
  profile: Profile;
  account: Pick<
    Account,
    | "id"
    | "email"
    | "phoneE164"
    | "emailVerifiedAt"
    | "phoneVerifiedAt"
    | "onboardingState"
    | "createdAt"
  >;
  acceptedConsentKeys: Set<string>;
  routeCount: number;
  primaryRoute:
    | {
        id: string;
        ownerRole: RouteOwnerRole;
        dailyRoute: Pick<
          DailyRoute,
          "homeAddress" | "destAddress" | "name"
        > | null;
        riderSavedRoute: Pick<
          RiderSavedRoute,
          "homeAddress" | "destAddress" | "name"
        > | null;
      }
    | null;
}): AdminRegistrationUser {
  const me = toMeResponse(
    {
      ...input.account,
      role: "user",
      passwordHash: null,
      googleSub: null,
      updatedAt: input.account.createdAt,
    } as Account,
    input.profile,
    input.acceptedConsentKeys,
  );

  const endpoints = routeEndpoints(
    input.primaryRoute?.dailyRoute ?? null,
    input.primaryRoute?.riderSavedRoute ?? null,
  );

  const prefs = asRecord(input.profile.commutePrefs);
  const schedule =
    normalizeWeeklySchedule(prefs?.weeklySchedule) ??
    ({ version: 1, days: [] } as const);
  const role = memberRole(input.profile.hasVehicle);

  return {
    accountId: input.account.id,
    displayName: input.profile.displayName,
    email: input.account.email,
    phoneE164: input.account.phoneE164,
    role,
    roleLabel: roleLabel(role),
    accountStatus: accountStatus(me.nextStep, input.account.onboardingState),
    onboardingCompleted: Boolean(me.setupCompleted),
    weeklyScheduleCompleted:
      Boolean(me.weeklyScheduleCompleted) ||
      isWeeklyScheduleComplete(input.profile.commutePrefs),
    emailVerified: Boolean(me.emailVerified),
    phoneVerified: Boolean(me.phoneVerified),
    consentsAccepted: Boolean(me.consentsAccepted),
    reviewStatus: me.reviewStatus ?? "not_required",
    registeredAt: input.account.createdAt.toISOString(),
    homeArea: input.profile.homeArea,
    workArea: input.profile.workArea,
    persona: input.profile.persona ?? asString(prefs?.persona),
    gender: asString(prefs?.gender),
    companyAsCaptain:
      asString(prefs?.companyAsDriver) ?? asString(prefs?.companyAsCaptain),
    companyAsCircler:
      asString(prefs?.companyAsRider) ?? asString(prefs?.companyAsCircler),
    weeklyDays: weeklyDaysSummary(schedule.days),
    weeklySchedule: schedule.days.map((d) => ({
      day: d.day,
      enabled: d.enabled,
      departureTime: d.departureTime,
      returnTime: d.returnTime,
    })),
    leaveAfter: asString(prefs?.leaveAfter),
    leaveBefore: asString(prefs?.leaveBefore),
    corridorStops: corridorStopsFromPrefs(prefs),
    paymentPrefs: paymentSummary(input.profile.paymentPrefs),
    vehicles: vehicleSummaries(input.profile.driverData),
    routes: {
      count: input.routeCount,
      primary: endpoints
        ? {
            commuteRouteId: input.primaryRoute!.id,
            ownerRole: input.primaryRoute!.ownerRole,
            from: endpoints.from,
            to: endpoints.to,
            label: endpoints.label,
          }
        : null,
    },
  };
}
