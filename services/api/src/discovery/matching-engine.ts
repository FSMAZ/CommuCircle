import type { Account, DailyRoute, Profile, RouteStop } from "@prisma/client";
import { RouteKind, RouteStopKind } from "@prisma/client";
import {
  haversineMeters,
  overlapsText,
  walkMinutesFromMeters,
} from "./geo";
import { isStructuredPlace } from "./structured-corridor";

export type MatchPlace = {
  address: string;
  lat: number;
  lng: number;
};

type DriverDataShape = {
  vehicleType?: string;
  brand?: string;
  model?: string;
  color?: string;
  seatsAvailable?: number;
  womenOnly?: boolean;
  preferQuiet?: boolean;
};

type RiderDataShape = {
  maxWalkMinutes?: number;
  preferQuiet?: boolean;
  preferences?: {
    maxWalkMinutes?: number;
    preferQuiet?: boolean;
    womenPreferred?: boolean;
    flexiblePickup?: boolean;
  } | null;
  travelTime?: { departAfter?: string; departBefore?: string } | null;
};

export type MatchFactor = {
  code: string;
  label: string;
  score: number;
  weight: number;
  detail: string;
};

export type ScoredPickup = {
  stopId: string | null;
  stopKind: "home" | "pickup" | "dropoff";
  address: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  arrivalTime: string | null;
  walkMeters: number;
  walkMinutes: number;
  factors: MatchFactor[];
  reasons: string[];
  score: number;
  trustScore: number;
  circleMatch: {
    matched: boolean;
    label: string;
    kind: "university" | "company" | "area" | "none";
  };
  scheduleMatch: {
    matched: boolean;
    days: string[];
    label: string;
  };
  trust: Array<{ code: string; label: string; ok: boolean }>;
};

type RouteBundle = DailyRoute & {
  stops: RouteStop[];
  account: Account & { profile: Profile | null };
};

/** Soft “close dest” band used for scoring copy. */
const DEST_RADIUS_M = 2000;
/** Hard reject only beyond this (city-scale corridors still match). */
const DEST_HARD_MAX_M = 9000;
const BOARD_RADIUS_M = 5000;

function structuredBoardingMatch(
  home: MatchPlace,
  route: DailyRoute,
  stops: RouteStop[],
  radiusMeters: number,
): boolean {
  if (!isStructuredPlace(home)) return false;
  if (
    haversineMeters(home, { lat: route.homeLat, lng: route.homeLng }) <=
    Math.max(radiusMeters, BOARD_RADIUS_M)
  ) {
    return true;
  }
  return stops.some(
    (s) =>
      haversineMeters(home, s) <=
      Math.max(radiusMeters, s.radiusMeters, 3500),
  );
}

function structuredDestinationMatch(
  destination: MatchPlace,
  route: DailyRoute,
  stops: RouteStop[],
): boolean {
  if (!isStructuredPlace(destination)) return false;
  if (
    haversineMeters(destination, {
      lat: route.destLat,
      lng: route.destLng,
    }) <= DEST_RADIUS_M
  ) {
    return true;
  }
  return stops.some((s) => haversineMeters(destination, s) <= DEST_RADIUS_M);
}

function textCorridorMatch(
  home: MatchPlace,
  destination: MatchPlace,
  route: DailyRoute,
  stops: RouteStop[],
  riderProfile: Profile,
  driverProfile: Profile | null,
): boolean {
  const homeText =
    overlapsText(home.address, route.homeAddress) ||
    overlapsText(home.address, driverProfile?.homeArea) ||
    overlapsText(riderProfile.homeArea, route.homeAddress) ||
    overlapsText(riderProfile.homeArea, driverProfile?.homeArea) ||
    stops.some((s) => overlapsText(home.address, s.address));
  const destText =
    overlapsText(destination.address, route.destAddress) ||
    overlapsText(destination.address, driverProfile?.workArea) ||
    overlapsText(riderProfile.workArea, route.destAddress) ||
    overlapsText(riderProfile.workArea, driverProfile?.workArea) ||
    stops.some((s) => overlapsText(destination.address, s.address));
  return homeText && destText;
}

function minutesFromHhmm(value?: string | null) {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) return null;
  const [h, m] = value.split(":").map(Number);
  return h! * 60 + m!;
}

function routeOverlapScore(
  home: MatchPlace,
  dest: MatchPlace,
  route: DailyRoute,
  stops: RouteStop[],
) {
  const homeToRouteHome = haversineMeters(home, {
    lat: route.homeLat,
    lng: route.homeLng,
  });
  const destToRouteDest = haversineMeters(dest, {
    lat: route.destLat,
    lng: route.destLng,
  });
  const nearStop = stops.some(
    (s) => haversineMeters(dest, s) <= DEST_RADIUS_M,
  );

  let score = 0;
  if (homeToRouteHome < 2500) score += 18;
  else if (homeToRouteHome < 5000) score += 8;
  if (destToRouteDest < DEST_RADIUS_M || nearStop) score += 28;
  else if (destToRouteDest < DEST_RADIUS_M * 2) score += 12;
  return {
    score: Math.min(40, score),
    detail:
      destToRouteDest < DEST_RADIUS_M || nearStop
        ? "Your destination sits on this shared car’s path"
        : "Partial corridor overlap toward your destination",
  };
}

function timeCompatibility(
  rider: Profile,
  arrivalTime: string | null,
  route: DailyRoute,
) {
  const riderData = (rider.riderData ?? {}) as RiderDataShape;
  const prefs = rider.commutePrefs as {
    leaveAfter?: string;
    leaveBefore?: string;
  } | null;
  const after =
    minutesFromHhmm(riderData.travelTime?.departAfter) ??
    minutesFromHhmm(prefs?.leaveAfter) ??
    minutesFromHhmm("07:30");
  const before =
    minutesFromHhmm(riderData.travelTime?.departBefore) ??
    minutesFromHhmm(prefs?.leaveBefore) ??
    minutesFromHhmm("09:30");
  const eta =
    minutesFromHhmm(arrivalTime) ??
    minutesFromHhmm(route.homeArrivalTime) ??
    after;

  if (eta == null || after == null || before == null) {
    return {
      score: 8,
      detail: "Time window not fully set: soft match",
    };
  }
  if (eta >= after && eta <= before) {
    return { score: 22, detail: `Pickup ETA ${arrivalTime ?? route.homeArrivalTime} fits your window` };
  }
  const delta = Math.min(Math.abs(eta - after), Math.abs(eta - before));
  if (delta <= 30) {
    return { score: 12, detail: "Close to your usual departure window" };
  }
  return { score: 0, detail: "Outside your usual travel window" };
}

function scheduleOverlap(rider: Profile, route: DailyRoute) {
  // Custom purpose trips match on stops first; days are soft.
  if (route.routeKind === RouteKind.custom) {
    return {
      score: 10,
      matchedDays: route.scheduleDays ?? [],
      detail: "Custom route · stop-based match",
    };
  }
  const prefs = (rider.commutePrefs ?? {}) as {
    days?: string[];
    fixedSchedules?: Array<{ days?: string[] }>;
  };
  const riderDays = new Set<string>([
    ...(prefs.days ?? []),
    ...(prefs.fixedSchedules ?? []).flatMap((s) => s.days ?? []),
  ]);
  const routeDays = route.scheduleDays ?? [];
  if (!riderDays.size || !routeDays.length) {
    return {
      score: 6,
      matchedDays: [] as string[],
      detail: "Schedule not fully set: soft match",
    };
  }
  const overlap = routeDays.filter((d) => riderDays.has(d));
  if (!overlap.length) {
    return {
      score: 0,
      matchedDays: [] as string[],
      detail: "No overlapping commute days",
    };
  }
  return {
    score: Math.min(22, 8 + overlap.length * 4),
    matchedDays: overlap,
    detail: `Schedule match · ${overlap.join(" ")}`,
  };
}

function preferenceScore(rider: Profile, driver: Profile | null) {
  const riderData = (rider.riderData ?? {}) as RiderDataShape;
  const driverData = (driver?.driverData ?? {}) as DriverDataShape;
  const factors: MatchFactor[] = [];

  const womenPreferred = Boolean(riderData.preferences?.womenPreferred);
  if (womenPreferred) {
    const ok = Boolean(driverData.womenOnly);
    factors.push({
      code: "gender",
      label: "Gender preference",
      score: ok ? 16 : 0,
      weight: 16,
      detail: ok
        ? "Matches your women-preferred preference"
        : "Women-preferred filter not met on this ride",
    });
  }

  const quietRider =
    Boolean(riderData.preferences?.preferQuiet) ||
    Boolean(riderData.preferQuiet);
  if (quietRider) {
    const ok = Boolean(driverData.preferQuiet);
    factors.push({
      code: "quiet",
      label: "Quiet ride",
      score: ok ? 10 : 3,
      weight: 10,
      detail: ok
        ? "This car also prefers a quieter cabin"
        : "Quiet preference soft-matched",
    });
  }

  return factors;
}

function circleMatch(rider: Profile, driver: Profile | null) {
  if (!driver) {
    return { matched: false, label: "Open circle", kind: "none" as const, score: 0 };
  }
  if (
    rider.persona &&
    driver.persona &&
    rider.persona === driver.persona &&
    (rider.persona === "student" || rider.persona === "employee")
  ) {
    const kind =
      rider.persona === "student"
        ? ("university" as const)
        : ("company" as const);
    const areaMatch =
      overlapsText(rider.workArea, driver.workArea) ||
      overlapsText(rider.homeArea, driver.homeArea);
    return {
      matched: true,
      label: areaMatch
        ? kind === "university"
          ? "University circle · shared campus area"
          : "Company circle · shared workplace area"
        : kind === "university"
          ? "University circle"
          : "Company circle",
      kind,
      score: areaMatch ? 24 : 16,
    };
  }
  if (overlapsText(rider.workArea, driver.workArea)) {
    return {
      matched: true,
      label: "Shared destination area",
      kind: "area" as const,
      score: 12,
    };
  }
  return { matched: false, label: "Open circle", kind: "none" as const, score: 2 };
}

function trustBundle(account: Account, profile: Profile | null) {
  const items = [
    {
      code: "email",
      label: "Email verified",
      ok: Boolean(account.emailVerifiedAt),
    },
    {
      code: "phone",
      label: "Phone verified",
      ok: Boolean(account.phoneVerifiedAt),
    },
    {
      code: "photo",
      label: "Photo verified",
      ok: Boolean(profile?.avatarUrl),
    },
    {
      code: "admin",
      label: "Admin approved",
      ok: profile?.reviewStatus === "approved",
    },
    {
      code: "driver_setup",
      label: "Car profile complete",
      ok: Boolean(profile?.driverSetupCompletedAt),
    },
  ];
  const trustScore = items.filter((i) => i.ok).length * 5;
  return { items, trustScore };
}

function buildReasons(factors: MatchFactor[], circleLabel: string) {
  return [
    ...factors
      .filter((f) => f.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((f) => f.detail),
    circleLabel !== "Open circle" ? circleLabel : null,
  ].filter(Boolean) as string[];
}

/**
 * Smart Ride Matching Engine: scores a shared-car route against seat-seeker intent.
 */
export function scoreRouteForRider(input: {
  route: RouteBundle;
  home: MatchPlace;
  destination: MatchPlace;
  radiusMeters: number;
  riderProfile: Profile;
}): ScoredPickup[] {
  const { route, home, destination, radiusMeters, riderProfile } = input;
  const destDistance = haversineMeters(destination, {
    lat: route.destLat,
    lng: route.destLng,
  });
  const nearDrop = route.stops.some(
    (s) => haversineMeters(destination, s) <= DEST_RADIUS_M,
  );
  const nearHomeBoard = haversineMeters(home, {
    lat: route.homeLat,
    lng: route.homeLng,
  }) <= Math.max(radiusMeters, 5000);
  const nearAnyBoardStop = route.stops.some(
    (s) => haversineMeters(home, s) <= Math.max(radiusMeters, s.radiusMeters, 3500),
  );
  const driverProfile = route.account.profile;
  const riderHomeStructured = isStructuredPlace(home);
  const riderDestStructured = isStructuredPlace(destination);
  const structuredBoard = structuredBoardingMatch(
    home,
    route,
    route.stops,
    radiusMeters,
  );
  const structuredDest = structuredDestinationMatch(
    destination,
    route,
    route.stops,
  );
  const textCorridor =
    !riderHomeStructured || !riderDestStructured
      ? textCorridorMatch(
          home,
          destination,
          route,
          route.stops,
          riderProfile,
          driverProfile,
        )
      : false;

  const corridorCompatible =
    riderHomeStructured && riderDestStructured
      ? structuredBoard && (structuredDest || nearDrop)
      : (riderHomeStructured ? structuredBoard : textCorridor) &&
        (riderDestStructured ? structuredDest || nearDrop : textCorridor);

  // Keep corridors that share a boarding stop even when ends are farther apart.
  if (
    !corridorCompatible &&
    destDistance > DEST_HARD_MAX_M &&
    !nearDrop &&
    !textCorridor &&
    !(nearHomeBoard || nearAnyBoardStop)
  ) {
    return [];
  }
  if (
    riderHomeStructured &&
    riderDestStructured &&
    !corridorCompatible
  ) {
    return [];
  }

  const overlap = routeOverlapScore(home, destination, route, route.stops);
  const circle = circleMatch(riderProfile, driverProfile);
  const schedule = scheduleOverlap(riderProfile, route);
  const trust = trustBundle(route.account, driverProfile);
  const prefFactors = preferenceScore(riderProfile, driverProfile);

  // Soft-eliminate when both sides set days and none overlap.
  if (
    schedule.score === 0 &&
    schedule.detail === "No overlapping commute days"
  ) {
    return [];
  }

  // Hard fail gender preference when womenPreferred and not womenOnly
  if (
    prefFactors.some((f) => f.code === "gender" && f.score === 0 && f.weight > 0)
  ) {
    const womenPreferred = Boolean(
      ((riderProfile.riderData ?? {}) as RiderDataShape).preferences
        ?.womenPreferred,
    );
    if (womenPreferred) return [];
  }

  // Board on home + every corridor stop so custom school/errand routes fill seats.
  const pickups: Array<{
    stopId: string | null;
    stopKind: "home" | "pickup" | "dropoff";
    address: string;
    lat: number;
    lng: number;
    radiusMeters: number;
    arrivalTime: string | null;
  }> = [
    {
      stopId: null,
      stopKind: "home",
      address: route.homeAddress,
      lat: route.homeLat,
      lng: route.homeLng,
      radiusMeters: route.homeRadiusMeters,
      arrivalTime: route.homeArrivalTime,
    },
    ...route.stops.map((s) => ({
      stopId: s.id,
      stopKind:
        s.kind === RouteStopKind.dropoff
          ? ("dropoff" as const)
          : ("pickup" as const),
      address: s.address,
      lat: s.lat,
      lng: s.lng,
      radiusMeters: Math.max(s.radiusMeters, 400),
      arrivalTime: s.arrivalTime,
    })),
  ];

  return pickups
    .map((stop) => {
      const walkMeters = Math.round(
        haversineMeters(home, { lat: stop.lat, lng: stop.lng }),
      );
      // Structured coords: honor stop radius; text-only corridors get a wider band.
      const corridorBoost =
        riderHomeStructured && structuredBoard
          ? Math.max(radiusMeters, stop.radiusMeters, 2500)
          : textCorridor
            ? 5000
            : 2500;
      const effectiveRadius = Math.max(
        radiusMeters,
        stop.radiusMeters,
        corridorBoost,
      );
      if (walkMeters > effectiveRadius) return null;

      const walkMinutes = walkMinutesFromMeters(walkMeters);
      const pickupFactor: MatchFactor = {
        code: "pickup_distance",
        label: "Pickup distance",
        score: Math.max(0, 30 - walkMinutes * 2.2),
        weight: 30,
        detail: `${walkMinutes} min walk (${walkMeters} m) to pickup`,
      };
      const destFactor: MatchFactor = {
        code: "destination",
        label: "Destination similarity",
        score: Math.max(0, 26 - destDistance / 120),
        weight: 26,
        detail:
          destDistance <= DEST_RADIUS_M || nearDrop
            ? "Destination closely matches this route"
            : "Destination is near this corridor",
      };
      const time = timeCompatibility(
        riderProfile,
        stop.arrivalTime,
        route,
      );
      const timeFactor: MatchFactor = {
        code: "time",
        label: "Time compatibility",
        score: time.score,
        weight: 22,
        detail: time.detail,
      };
      const seatsFactor: MatchFactor = {
        code: "seats",
        label: "Seat availability",
        score: Math.min(14, route.seatsAvailable * 5),
        weight: 14,
        detail:
          route.seatsAvailable > 1
            ? `${route.seatsAvailable} seats open`
            : "1 seat open",
      };
      const overlapFactor: MatchFactor = {
        code: "route_overlap",
        label: "Route overlap",
        score: overlap.score,
        weight: 40,
        detail: overlap.detail,
      };
      const scheduleFactor: MatchFactor = {
        code: "schedule",
        label: "Schedule match",
        score: schedule.score,
        weight: 22,
        detail: schedule.detail,
      };
      const circleFactor: MatchFactor = {
        code: "circle",
        label:
          circle.kind === "university"
            ? "University"
            : circle.kind === "company"
              ? "Company"
              : "Circle",
        score: circle.score,
        weight: 24,
        detail: circle.label,
      };
      const trustFactor: MatchFactor = {
        code: "trust",
        label: "Trust score",
        score: trust.trustScore,
        weight: 24,
        detail: `${trust.items.filter((t) => t.ok).length}/${trust.items.length} trust checks passed`,
      };

      const factors = [
        pickupFactor,
        destFactor,
        timeFactor,
        seatsFactor,
        overlapFactor,
        scheduleFactor,
        circleFactor,
        trustFactor,
        ...prefFactors,
      ];

      const score = Math.round(
        factors.reduce((sum, f) => sum + f.score, 0),
      );

      return {
        ...stop,
        walkMeters,
        walkMinutes,
        factors,
        reasons: buildReasons(factors, circle.label),
        score,
        trustScore: trust.trustScore,
        circleMatch: {
          matched: circle.matched,
          label: circle.label,
          kind: circle.kind,
        },
        scheduleMatch: {
          matched: schedule.matchedDays.length > 0,
          days: schedule.matchedDays,
          label: schedule.detail,
        },
        trust: trust.items,
      } satisfies ScoredPickup;
    })
    .filter((m): m is ScoredPickup => Boolean(m))
    .sort((a, b) => b.score - a.score);
}
