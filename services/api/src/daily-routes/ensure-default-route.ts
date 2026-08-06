import {
  DailyRouteStatus,
  RouteKind,
  ScheduleMode,
  type Profile,
  type PrismaClient,
} from "@prisma/client";
import { resolvePakistanPlace } from "../geo/pakistan-place-resolve";

type DriverDataShape = {
  seatsAvailable?: number;
  defaultRoute?: { from?: string; to?: string } | null;
  schedule?: {
    days?: string[];
    departAfter?: string;
    departBefore?: string;
  } | null;
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

/**
 * Publish an active DailyRoute from profile corridor text when the driver
 * finished setup but never saved a mapped drive. Uses local Pakistan catalog
 * coords (no Google billing).
 */
export async function ensureDefaultDailyRoute(
  prisma: PrismaClient,
  accountId: string,
  profile: Profile,
) {
  const existing = await prisma.dailyRoute.findFirst({
    where: { accountId, status: DailyRouteStatus.active },
    select: { id: true },
  });
  if (existing) return existing;

  const data = (profile.driverData ?? {}) as DriverDataShape;
  const commute = (profile.commutePrefs ?? {}) as {
    cityName?: string;
    days?: string[];
    leaveAfter?: string;
    fixedSchedules?: Array<{ from?: string; to?: string; days?: string[] }>;
  };
  const primarySchedule = commute.fixedSchedules?.[0];

  const fromText =
    data.defaultRoute?.from?.trim() ||
    profile.homeArea?.trim() ||
    primarySchedule?.from?.trim() ||
    "";
  const toText =
    data.defaultRoute?.to?.trim() ||
    profile.workArea?.trim() ||
    primarySchedule?.to?.trim() ||
    "";

  if (!fromText || !toText) return null;

  const cityHint = commute.cityName ?? null;
  const home = resolvePakistanPlace(fromText, cityHint);
  const dest = resolvePakistanPlace(toText, cityHint);
  if (!home || !dest) return null;

  const seats = Math.max(1, data.seatsAvailable ?? 2);
  const days =
    data.schedule?.days?.length
      ? data.schedule.days
      : commute.days?.length
        ? commute.days
        : WEEKDAYS;
  const homeArrival =
    data.schedule?.departAfter ?? commute.leaveAfter ?? "08:00";

  return prisma.dailyRoute.create({
    data: {
      accountId,
      name: `${home.areaName} → ${dest.areaName}`,
      homeAddress: home.address,
      homeLat: home.lat,
      homeLng: home.lng,
      homeRadiusMeters: 800,
      homeArrivalTime: homeArrival,
      destAddress: dest.address,
      destLat: dest.lat,
      destLng: dest.lng,
      destRadiusMeters: 800,
      seatsAvailable: seats,
      routeKind: RouteKind.fixed,
      scheduleMode: ScheduleMode.custom,
      scheduleDays: days,
      status: DailyRouteStatus.active,
    },
    select: { id: true },
  });
}

/** Backfill missing published drives before a discovery search. */
export async function backfillDriverRoutes(prisma: PrismaClient, limit = 50) {
  const withRoutes = await prisma.dailyRoute.findMany({
    where: { status: DailyRouteStatus.active },
    select: { accountId: true },
    distinct: ["accountId"],
  });
  const haveRoute = new Set(withRoutes.map((r) => r.accountId));

  const drivers = await prisma.profile.findMany({
    where: {
      hasVehicle: true,
      driverSetupCompletedAt: { not: null },
    },
    take: limit,
    orderBy: { updatedAt: "desc" },
  });

  let created = 0;
  for (const profile of drivers) {
    if (haveRoute.has(profile.accountId)) continue;
    const row = await ensureDefaultDailyRoute(
      prisma,
      profile.accountId,
      profile,
    );
    if (row) created += 1;
  }
  return created;
}
