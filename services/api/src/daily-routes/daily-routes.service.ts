import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  DailyRouteStatus,
  RouteKind,
  type DailyRoute,
  type Profile,
  type RouteStop,
  ScheduleMode,
} from "@prisma/client";
import { CommunityAreasService } from "../community/community-areas.service";
import { PrismaService } from "../prisma/prisma.service";
import {
  RouteKindDto,
  RouteStopKindDto,
  ScheduleModeDto,
  UpsertDailyRouteDto,
} from "./daily-routes.dto";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const WEEKENDS = ["Sat", "Sun"];
const ALL_DAYS = [...WEEKDAYS, ...WEEKENDS];

type DriverDataShape = {
  seatsAvailable?: number;
  defaultRoute?: { from?: string; to?: string } | null;
};

@Injectable()
export class DailyRoutesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly communityAreas: CommunityAreasService,
  ) {}

  async requireDriver(accountId: string) {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: accountId },
      include: { profile: true },
    });
    const profile = account.profile;
    if (!profile || profile.hasVehicle !== true) {
      throw new ForbiddenException({
        code: "NOT_A_DRIVER",
        message: "Daily routes are for members sharing a car.",
      });
    }
    if (!profile.driverSetupCompletedAt && !profile.detailsSetupCompletedAt) {
      throw new ForbiddenException({
        code: "DRIVER_SETUP_INCOMPLETE",
        message: "Finish your car profile before creating daily routes.",
      });
    }
    return profile;
  }

  plannerHints(profile: Profile) {
    const data = (profile.driverData ?? {}) as DriverDataShape;
    return {
      homeArea: profile.homeArea,
      workArea: profile.workArea,
      defaultRoute: data.defaultRoute ?? {
        from: profile.homeArea ?? "",
        to: profile.workArea ?? "",
      },
      seatsAvailable: data.seatsAvailable ?? 2,
    };
  }

  serialize(route: DailyRoute & { stops: RouteStop[] }) {
    return {
      id: route.id,
      name: route.name,
      home: {
        address: route.homeAddress,
        lat: route.homeLat,
        lng: route.homeLng,
        placeId: route.homePlaceId,
        radiusMeters: route.homeRadiusMeters,
        arrivalTime: route.homeArrivalTime,
      },
      destination: {
        address: route.destAddress,
        lat: route.destLat,
        lng: route.destLng,
        placeId: route.destPlaceId,
        radiusMeters: route.destRadiusMeters,
        arrivalTime: route.destArrivalTime,
      },
      stops: [...route.stops]
        .sort((a, b) => a.sequence - b.sequence)
        .map((s) => ({
          id: s.id,
          kind: s.kind,
          sequence: s.sequence,
          address: s.address,
          lat: s.lat,
          lng: s.lng,
          placeId: s.placeId,
          radiusMeters: s.radiusMeters,
          arrivalTime: s.arrivalTime,
          optional: s.optional,
        })),
      seatsAvailable: route.seatsAvailable,
      routeKind: route.routeKind,
      scheduleMode: route.scheduleMode,
      scheduleDays: route.scheduleDays,
      encodedPolyline: route.encodedPolyline,
      distanceMeters: route.distanceMeters,
      durationSeconds: route.durationSeconds,
      status: route.status,
      createdAt: route.createdAt.toISOString(),
      updatedAt: route.updatedAt.toISOString(),
    };
  }

  scheduleSuggestions(profile: Profile) {
    const commute = (profile.commutePrefs ?? {}) as {
      fixedSchedules?: Array<{
        id?: string;
        label?: string;
        category?: string;
        from?: string;
        to?: string;
        days?: string[];
        leaveAfter?: string;
        leaveBefore?: string;
      }>;
      days?: string[];
      leaveAfter?: string;
    };
    const fromSchedules = (commute.fixedSchedules ?? [])
      .filter((s) => s.from?.trim() && s.to?.trim())
      .map((s, index) => ({
        id: s.id ?? `fixed-${index}`,
        kind: "fixed" as const,
        label: s.label?.trim() || s.category || "Fixed schedule",
        from: s.from!.trim(),
        to: s.to!.trim(),
        days: s.days?.length ? s.days : [...WEEKDAYS],
        leaveAfter: s.leaveAfter ?? commute.leaveAfter ?? "08:00",
        leaveBefore: s.leaveBefore ?? "09:30",
      }));
    if (fromSchedules.length) return fromSchedules;
    if (profile.homeArea?.trim() && profile.workArea?.trim()) {
      return [
        {
          id: "profile-corridor",
          kind: "fixed" as const,
          label: "Your usual commute",
          from: profile.homeArea.trim(),
          to: profile.workArea.trim(),
          days: commute.days?.length ? commute.days : [...WEEKDAYS],
          leaveAfter: commute.leaveAfter ?? "08:00",
          leaveBefore: "09:30",
        },
      ];
    }
    return [];
  }

  validatePayload(body: UpsertDailyRouteDto) {
    const days = normalizeDays(body.scheduleMode, body.scheduleDays);
    if (!days.length) {
      throw new BadRequestException({
        code: "INVALID_SCHEDULE",
        message: "Pick at least one day for your recurring schedule.",
      });
    }

    const sorted = [...body.stops].sort((a, b) => a.sequence - b.sequence);
    let seenDropoff = false;
    for (const stop of sorted) {
      if (stop.kind === RouteStopKindDto.dropoff) seenDropoff = true;
      if (stop.kind === RouteStopKindDto.pickup && seenDropoff) {
        throw new BadRequestException({
          code: "INVALID_STOP_ORDER",
          message: "Pickup stops must come before drop-off stops.",
        });
      }
    }

    return { days, sorted };
  }

  async list(accountId: string) {
    const profile = await this.requireDriver(accountId);
    const routes = await this.prisma.dailyRoute.findMany({
      where: { accountId, status: DailyRouteStatus.active },
      include: { stops: true },
      orderBy: { updatedAt: "desc" },
    });
    return {
      items: routes.map((r) => this.serialize(r)),
      hints: this.plannerHints(profile),
      scheduleSuggestions: this.scheduleSuggestions(profile),
    };
  }

  async get(accountId: string, id: string) {
    await this.requireDriver(accountId);
    const route = await this.prisma.dailyRoute.findFirst({
      where: { id, accountId, status: DailyRouteStatus.active },
      include: { stops: true },
    });
    if (!route) {
      throw new NotFoundException({
        code: "ROUTE_NOT_FOUND",
        message: "Daily route not found.",
      });
    }
    return this.serialize(route);
  }

  async create(accountId: string, body: UpsertDailyRouteDto) {
    await this.requireDriver(accountId);
    const { days, sorted } = this.validatePayload(body);

    const route = await this.prisma.dailyRoute.create({
      data: {
        accountId,
        name: body.name?.trim() || null,
        homeAddress: body.home.address.trim(),
        homeLat: body.home.lat,
        homeLng: body.home.lng,
        homePlaceId: body.home.placeId ?? null,
        homeRadiusMeters: body.home.radiusMeters ?? 800,
        homeArrivalTime: body.home.arrivalTime ?? null,
        destAddress: body.destination.address.trim(),
        destLat: body.destination.lat,
        destLng: body.destination.lng,
        destPlaceId: body.destination.placeId ?? null,
        destRadiusMeters: body.destination.radiusMeters ?? 800,
        destArrivalTime: body.destination.arrivalTime ?? null,
        seatsAvailable: body.seatsAvailable,
        routeKind: (body.routeKind ?? RouteKindDto.fixed) as RouteKind,
        scheduleMode: body.scheduleMode as ScheduleMode,
        scheduleDays: days,
        encodedPolyline: body.encodedPolyline ?? null,
        distanceMeters: body.distanceMeters ?? null,
        durationSeconds: body.durationSeconds ?? null,
        stops: {
          create: sorted.map((s, index) => ({
            kind: s.kind,
            sequence: index,
            address: s.address.trim(),
            lat: s.lat,
            lng: s.lng,
            placeId: s.placeId ?? null,
            radiusMeters: s.radiusMeters ?? 200,
            arrivalTime: s.arrivalTime ?? null,
            optional:
              s.optional ?? s.kind === RouteStopKindDto.dropoff,
          })),
        },
      },
      include: { stops: true },
    });

    // Keep profile corridor in sync so seat search can text-match the same areas.
    const profile = await this.prisma.profile.findUnique({
      where: { accountId },
    });
    if (profile) {
      const data = (profile.driverData ?? {}) as DriverDataShape;
      await this.prisma.profile.update({
        where: { accountId },
        data: {
          homeArea: body.home.address.trim(),
          workArea: body.destination.address.trim(),
          driverData: {
            ...data,
            seatsAvailable: body.seatsAvailable,
            defaultRoute: {
              from: body.home.address.trim(),
              to: body.destination.address.trim(),
            },
          },
        },
      });
    }

    await this.communityAreas.feedFromRoute([
      body.home,
      ...sorted.map((s) => ({
        address: s.address,
        lat: s.lat,
        lng: s.lng,
      })),
      body.destination,
    ]);

    return this.serialize(route);
  }

  async update(accountId: string, id: string, body: UpsertDailyRouteDto) {
    await this.requireDriver(accountId);
    const existing = await this.prisma.dailyRoute.findFirst({
      where: { id, accountId, status: DailyRouteStatus.active },
    });
    if (!existing) {
      throw new NotFoundException({
        code: "ROUTE_NOT_FOUND",
        message: "Daily route not found.",
      });
    }

    const { days, sorted } = this.validatePayload(body);

    const route = await this.prisma.$transaction(async (tx) => {
      await tx.routeStop.deleteMany({ where: { dailyRouteId: id } });
      return tx.dailyRoute.update({
        where: { id },
        data: {
          name: body.name?.trim() || null,
          homeAddress: body.home.address.trim(),
          homeLat: body.home.lat,
          homeLng: body.home.lng,
          homePlaceId: body.home.placeId ?? null,
          homeRadiusMeters: body.home.radiusMeters ?? 200,
          homeArrivalTime: body.home.arrivalTime ?? null,
          destAddress: body.destination.address.trim(),
          destLat: body.destination.lat,
          destLng: body.destination.lng,
          destPlaceId: body.destination.placeId ?? null,
          destRadiusMeters: body.destination.radiusMeters ?? 200,
          destArrivalTime: body.destination.arrivalTime ?? null,
          seatsAvailable: body.seatsAvailable,
          routeKind: (body.routeKind ?? RouteKindDto.fixed) as RouteKind,
          scheduleMode: body.scheduleMode as ScheduleMode,
          scheduleDays: days,
          encodedPolyline: body.encodedPolyline ?? null,
          distanceMeters: body.distanceMeters ?? null,
          durationSeconds: body.durationSeconds ?? null,
          stops: {
            create: sorted.map((s, index) => ({
              kind: s.kind,
              sequence: index,
              address: s.address.trim(),
              lat: s.lat,
              lng: s.lng,
              placeId: s.placeId ?? null,
              radiusMeters: s.radiusMeters ?? 200,
              arrivalTime: s.arrivalTime ?? null,
              optional:
                s.optional ?? s.kind === RouteStopKindDto.dropoff,
            })),
          },
        },
        include: { stops: true },
      });
    });

    await this.communityAreas.feedFromRoute([
      body.home,
      ...sorted.map((s) => ({
        address: s.address,
        lat: s.lat,
        lng: s.lng,
      })),
      body.destination,
    ]);

    return this.serialize(route);
  }

  async archive(accountId: string, id: string) {
    await this.requireDriver(accountId);
    const existing = await this.prisma.dailyRoute.findFirst({
      where: { id, accountId, status: DailyRouteStatus.active },
    });
    if (!existing) {
      throw new NotFoundException({
        code: "ROUTE_NOT_FOUND",
        message: "Daily route not found.",
      });
    }
    await this.prisma.dailyRoute.update({
      where: { id },
      data: { status: DailyRouteStatus.archived },
    });
    return { message: "Daily route archived." };
  }
}

function normalizeDays(mode: ScheduleModeDto, days: string[]) {
  if (mode === ScheduleModeDto.weekdays) return [...WEEKDAYS];
  if (mode === ScheduleModeDto.weekends) return [...WEEKENDS];
  const unique = [...new Set(days.map((d) => d.trim()).filter(Boolean))];
  return unique.filter((d) => ALL_DAYS.includes(d));
}
