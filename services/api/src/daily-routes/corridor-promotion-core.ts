import {
  RouteOwnerRole,
  ScheduleMode,
  type Profile,
} from "@prisma/client";

import {
  applyOptionalCoordinatePair,
  isValidPakistanCoordinate,
} from "../common/location-patch";
import {
  normalizeWeeklySchedule,
  WEEK_DAY_IDS,
  type WeekDayId,
} from "../common/weekly-schedule";
import { resolveReliablePakistanPlace } from "../geo/pakistan-place-resolve";
import {
  corridorFingerprint,
  corridorFingerprintFromDailyRoute,
} from "./corridor-fingerprint";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const WEEKENDS = ["Sat", "Sun"];
const ALL_DAYS = [...WEEKDAYS, ...WEEKENDS];

export type PromotionSkipReason =
  | "missing_corridor"
  | "unresolved_coordinates"
  | "missing_schedule"
  | "already_structured"
  | "existing_different_route"
  | "routing_unavailable"
  | "role_unset"
  | "not_onboarded";

export type EndpointSource = "pinned" | "legacy_catalog";

export type PromotionEndpoint = {
  address: string;
  lat: number;
  lng: number;
  source: EndpointSource;
  textSource: string;
};

export type PromotionStopDraft = {
  address: string;
  lat: number;
  lng: number;
  sequence: number;
};

export type NormalizedPromotionSchedule = {
  scheduleMode: ScheduleMode;
  scheduleDays: string[];
  homeArrivalTime: string | null;
  destArrivalTime: string | null;
  sources: string[];
};

export type CorridorPromotionDraft = {
  ownerRole: RouteOwnerRole;
  home: PromotionEndpoint;
  destination: PromotionEndpoint;
  stops: PromotionStopDraft[];
  stopsSkipped: string[];
  schedule: NormalizedPromotionSchedule;
  seatsAvailable: number | null;
};

export type CorridorPromotionEvaluation = {
  accountId: string;
  hasVehicle: boolean | null;
  eligible: boolean;
  reason?: PromotionSkipReason;
  draft?: CorridorPromotionDraft;
  detectedSources: {
    homeText?: string;
    destinationText?: string;
    hasPinnedHome: boolean;
    hasPinnedDestination: boolean;
  };
};

type DriverDataShape = {
  seatsAvailable?: number;
  defaultRoute?: { from?: string; to?: string } | null;
  schedule?: {
    days?: string[];
    departAfter?: string;
    departBefore?: string;
  } | null;
};

type RiderDataShape = {
  commuteRoute?: { from?: string; to?: string } | null;
  pickupArea?: string;
  dropoffArea?: string;
};

type CommutePrefsShape = {
  cityName?: string;
  days?: string[];
  leaveAfter?: string;
  leaveBefore?: string;
  routeStops?: string[];
  fixedSchedules?: Array<{ from?: string; to?: string; days?: string[] }>;
  weeklySchedule?: unknown;
};

function asCommutePrefs(value: unknown): CommutePrefsShape {
  return (value ?? {}) as CommutePrefsShape;
}

function asDriverData(value: unknown): DriverDataShape {
  return (value ?? {}) as DriverDataShape;
}

function asRiderData(value: unknown): RiderDataShape {
  return (value ?? {}) as RiderDataShape;
}

function resolveEndpointText(
  profile: Profile,
  kind: "home" | "destination",
): { text: string; textSource: string } | null {
  const commute = asCommutePrefs(profile.commutePrefs);
  const driver = asDriverData(profile.driverData);
  const rider = asRiderData(profile.riderData);
  const primarySchedule = commute.fixedSchedules?.[0];

  if (kind === "home") {
    const candidates: Array<{ text: string; textSource: string }> = [
      { text: profile.homeArea?.trim() ?? "", textSource: "homeArea" },
      { text: primarySchedule?.from?.trim() ?? "", textSource: "commutePrefs.fixedSchedules[0].from" },
      { text: driver.defaultRoute?.from?.trim() ?? "", textSource: "driverData.defaultRoute.from" },
      { text: rider.pickupArea?.trim() ?? "", textSource: "riderData.pickupArea" },
      { text: rider.commuteRoute?.from?.trim() ?? "", textSource: "riderData.commuteRoute.from" },
    ];
    const hit = candidates.find((c) => c.text.length > 0);
    return hit ?? null;
  }

  const candidates: Array<{ text: string; textSource: string }> = [
    { text: profile.workArea?.trim() ?? "", textSource: "workArea" },
    { text: primarySchedule?.to?.trim() ?? "", textSource: "commutePrefs.fixedSchedules[0].to" },
    { text: driver.defaultRoute?.to?.trim() ?? "", textSource: "driverData.defaultRoute.to" },
    { text: rider.dropoffArea?.trim() ?? "", textSource: "riderData.dropoffArea" },
    { text: rider.commuteRoute?.to?.trim() ?? "", textSource: "riderData.commuteRoute.to" },
  ];
  const hit = candidates.find((c) => c.text.length > 0);
  return hit ?? null;
}

function resolvePinnedEndpoint(
  profile: Profile,
  kind: "home" | "destination",
  fallbackAddress: string,
): PromotionEndpoint | null {
  const lat = kind === "home" ? profile.homeLat : profile.workLat;
  const lng = kind === "home" ? profile.homeLng : profile.workLng;
  const coords = applyOptionalCoordinatePair(lat, lng);
  if (!coords) return null;

  const address =
    (kind === "home" ? profile.homeArea : profile.workArea)?.trim() ||
    fallbackAddress;

  return {
    address,
    lat: coords.lat,
    lng: coords.lng,
    source: "pinned",
    textSource:
      kind === "home"
        ? "profile.homeLat/homeLng"
        : "profile.workLat/workLng",
  };
}

function resolveTextEndpoint(
  text: string,
  textSource: string,
  cityHint: string | null,
): PromotionEndpoint | null {
  const resolved = resolveReliablePakistanPlace(text, cityHint);
  if (!resolved) return null;
  if (!isValidPakistanCoordinate(resolved.lat, resolved.lng)) return null;
  return {
    address: resolved.address,
    lat: resolved.lat,
    lng: resolved.lng,
    source: "legacy_catalog",
    textSource,
  };
}

export function deriveScheduleMode(days: string[]): ScheduleMode {
  const unique = [...new Set(days.map((d) => d.trim()).filter(Boolean))];
  const set = new Set(unique);
  if (unique.length === ALL_DAYS.length && ALL_DAYS.every((d) => set.has(d))) {
    return ScheduleMode.daily;
  }
  if (
    unique.length === WEEKDAYS.length &&
    WEEKDAYS.every((d) => set.has(d)) &&
    !WEEKENDS.some((d) => set.has(d))
  ) {
    return ScheduleMode.weekdays;
  }
  if (
    unique.length === WEEKENDS.length &&
    WEEKENDS.every((d) => set.has(d)) &&
    !WEEKDAYS.some((d) => set.has(d))
  ) {
    return ScheduleMode.weekends;
  }
  return ScheduleMode.custom;
}

export function normalizePromotionSchedule(
  profile: Profile,
): { schedule: NormalizedPromotionSchedule } | { reason: "missing_schedule" } {
  const commute = asCommutePrefs(profile.commutePrefs);
  const driver = asDriverData(profile.driverData);
  const sources: string[] = [];
  let days: string[] | null = null;

  const weekly = normalizeWeeklySchedule(commute.weeklySchedule);
  if (weekly) {
    const enabled = weekly.days.filter((d) => d.enabled).map((d) => d.day);
    if (enabled.length > 0) {
      days = enabled;
      sources.push("commutePrefs.weeklySchedule");
    }
  }

  if (!days && driver.schedule?.days?.length) {
    days = driver.schedule.days.filter(Boolean);
    sources.push("driverData.schedule.days");
  }

  const primarySchedule = commute.fixedSchedules?.[0];
  if (!days && primarySchedule?.days?.length) {
    days = primarySchedule.days.filter(Boolean);
    sources.push("commutePrefs.fixedSchedules[0].days");
  }

  if (!days && commute.days?.length) {
    days = commute.days.filter(Boolean);
    sources.push("commutePrefs.days");
  }

  if (!days) {
    return { reason: "missing_schedule" };
  }

  const validDays = days.filter((d): d is WeekDayId =>
    (WEEK_DAY_IDS as readonly string[]).includes(d),
  );
  if (validDays.length === 0) {
    return { reason: "missing_schedule" };
  }

  let homeArrivalTime =
    driver.schedule?.departAfter?.trim() ||
    commute.leaveAfter?.trim() ||
    null;
  let destArrivalTime =
    driver.schedule?.departBefore?.trim() ||
    commute.leaveBefore?.trim() ||
    null;

  if (weekly) {
    const firstEnabled = weekly.days.find((d) => d.enabled);
    if (firstEnabled) {
      if (!homeArrivalTime) {
        homeArrivalTime = firstEnabled.departureTime;
        sources.push("weeklySchedule.departureTime");
      }
      if (!destArrivalTime && firstEnabled.returnTime) {
        destArrivalTime = firstEnabled.returnTime;
        sources.push("weeklySchedule.returnTime");
      }
    }
  }

  return {
    schedule: {
      scheduleMode: deriveScheduleMode(validDays),
      scheduleDays: [...new Set(validDays)],
      homeArrivalTime,
      destArrivalTime,
      sources,
    },
  };
}

export function resolvePromotionStops(profile: Profile): {
  stops: PromotionStopDraft[];
  skipped: string[];
} {
  const commute = asCommutePrefs(profile.commutePrefs);
  const raw = commute.routeStops;
  if (!Array.isArray(raw)) {
    return { stops: [], skipped: [] };
  }

  const cityHint = commute.cityName ?? null;
  const stops: PromotionStopDraft[] = [];
  const skipped: string[] = [];
  const seen = new Set<string>();

  for (const item of raw) {
    const text = typeof item === "string" ? item.trim() : "";
    if (!text) continue;

    const resolved = resolveReliablePakistanPlace(text, cityHint);
    if (!resolved || !isValidPakistanCoordinate(resolved.lat, resolved.lng)) {
      skipped.push(text);
      continue;
    }

    const fp = `${resolved.lat.toFixed(4)},${resolved.lng.toFixed(4)}`;
    if (seen.has(fp)) continue;
    seen.add(fp);

    stops.push({
      address: resolved.address,
      lat: resolved.lat,
      lng: resolved.lng,
      sequence: stops.length,
    });
  }

  return { stops, skipped };
}

export function promotionFingerprintFromDraft(draft: CorridorPromotionDraft): string {
  return corridorFingerprint(
    { lat: draft.home.lat, lng: draft.home.lng },
    { lat: draft.destination.lat, lng: draft.destination.lng },
    draft.stops.map((s) => ({ lat: s.lat, lng: s.lng })),
  );
}

export function riderRouteFingerprint(route: {
  homeLat: number;
  homeLng: number;
  destLat: number;
  destLng: number;
}): string {
  return corridorFingerprint(
    { lat: route.homeLat, lng: route.homeLng },
    { lat: route.destLat, lng: route.destLng },
    [],
  );
}

export function evaluateCorridorPromotion(
  profile: Profile,
): CorridorPromotionEvaluation {
  const accountId = profile.accountId;
  const hasVehicle = profile.hasVehicle;

  if (!profile.setupCompletedAt) {
    return {
      accountId,
      hasVehicle,
      eligible: false,
      reason: "not_onboarded",
      detectedSources: {
        hasPinnedHome: applyOptionalCoordinatePair(profile.homeLat, profile.homeLng) != null,
        hasPinnedDestination:
          applyOptionalCoordinatePair(profile.workLat, profile.workLng) != null,
      },
    };
  }

  if (hasVehicle !== true && hasVehicle !== false) {
    return {
      accountId,
      hasVehicle,
      eligible: false,
      reason: "role_unset",
      detectedSources: {
        hasPinnedHome: applyOptionalCoordinatePair(profile.homeLat, profile.homeLng) != null,
        hasPinnedDestination:
          applyOptionalCoordinatePair(profile.workLat, profile.workLng) != null,
      },
    };
  }

  const commute = asCommutePrefs(profile.commutePrefs);
  const cityHint = commute.cityName ?? null;
  const homeText = resolveEndpointText(profile, "home");
  const destText = resolveEndpointText(profile, "destination");

  const detectedSources = {
    homeText: homeText?.text,
    destinationText: destText?.text,
    hasPinnedHome:
      applyOptionalCoordinatePair(profile.homeLat, profile.homeLng) != null,
    hasPinnedDestination:
      applyOptionalCoordinatePair(profile.workLat, profile.workLng) != null,
  };

  if (!homeText && !detectedSources.hasPinnedHome) {
    return {
      accountId,
      hasVehicle,
      eligible: false,
      reason: "missing_corridor",
      detectedSources,
    };
  }

  if (!destText && !detectedSources.hasPinnedDestination) {
    return {
      accountId,
      hasVehicle,
      eligible: false,
      reason: "missing_corridor",
      detectedSources,
    };
  }

  const home =
    resolvePinnedEndpoint(profile, "home", homeText?.text ?? "") ??
    (homeText
      ? resolveTextEndpoint(homeText.text, homeText.textSource, cityHint)
      : null);

  const destination =
    resolvePinnedEndpoint(profile, "destination", destText?.text ?? "") ??
    (destText
      ? resolveTextEndpoint(destText.text, destText.textSource, cityHint)
      : null);

  if (!home || !destination) {
    return {
      accountId,
      hasVehicle,
      eligible: false,
      reason: "unresolved_coordinates",
      detectedSources,
    };
  }

  const scheduleResult = normalizePromotionSchedule(profile);
  if ("reason" in scheduleResult) {
    return {
      accountId,
      hasVehicle,
      eligible: false,
      reason: "missing_schedule",
      detectedSources,
    };
  }

  const { stops, skipped } = resolvePromotionStops(profile);
  const driver = asDriverData(profile.driverData);

  const draft: CorridorPromotionDraft = {
    ownerRole: hasVehicle ? RouteOwnerRole.DRIVER : RouteOwnerRole.RIDER,
    home,
    destination,
    stops,
    stopsSkipped: skipped,
    schedule: scheduleResult.schedule,
    seatsAvailable:
      hasVehicle === true
        ? Math.max(1, driver.seatsAvailable ?? 2)
        : null,
  };

  return {
    accountId,
    hasVehicle,
    eligible: true,
    draft,
    detectedSources,
  };
}

export type ExistingRouteContext = {
  dailyRoutes: Array<
    Parameters<typeof corridorFingerprintFromDailyRoute>[0] & { id: string }
  >;
  riderSavedRoutes: Array<{
    id: string;
    homeLat: number;
    homeLng: number;
    destLat: number;
    destLng: number;
  }>;
};

export function classifyExistingRoutes(
  evaluation: CorridorPromotionEvaluation,
  existing: ExistingRouteContext,
): PromotionSkipReason | null {
  if (!evaluation.eligible || !evaluation.draft) return evaluation.reason ?? null;

  const fingerprint = promotionFingerprintFromDraft(evaluation.draft);
  const isDriver = evaluation.draft.ownerRole === RouteOwnerRole.DRIVER;

  if (isDriver) {
    if (existing.dailyRoutes.length === 0) return null;
    const equivalent = existing.dailyRoutes.some(
      (route) => corridorFingerprintFromDailyRoute(route) === fingerprint,
    );
    if (equivalent) return "already_structured";
    return "existing_different_route";
  }

  if (existing.riderSavedRoutes.length === 0) return null;
  const equivalent = existing.riderSavedRoutes.some(
    (route) => riderRouteFingerprint(route) === fingerprint,
  );
  if (equivalent) return "already_structured";
  return "existing_different_route";
}
