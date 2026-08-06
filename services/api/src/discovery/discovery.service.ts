import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  DailyRouteStatus,
  ReviewStatus,
  RideRequestStatus,
  RouteStopKind,
  type Account,
  type DailyRoute,
  type Profile,
  type RideRequest,
  type RouteStop,
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CommunityAreasService } from "../community/community-areas.service";
import { backfillDriverRoutes } from "../daily-routes/ensure-default-route";
import {
  CreateRideRequestDto,
  DiscoverySearchDto,
} from "./discovery.dto";
import { scoreRouteForRider } from "./matching-engine";

type DriverDataShape = {
  vehicleType?: string;
  brand?: string;
  model?: string;
  color?: string;
  seatsAvailable?: number;
  vehicles?: Array<{ photos?: string[] }>;
};

type RiderDataShape = {
  maxWalkMinutes?: number;
  preferences?: { maxWalkMinutes?: number } | null;
  pickupArea?: string;
  dropoffArea?: string;
  commuteRoute?: { from?: string; to?: string } | null;
};

@Injectable()
export class DiscoveryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly communityAreas: CommunityAreasService,
  ) {}

  async requireRider(accountId: string) {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: accountId },
      include: { profile: true },
    });
    let profile = account.profile;
    if (!profile || profile.hasVehicle !== false) {
      throw new ForbiddenException({
        code: "NOT_A_RIDER",
        message: "Seat search is for members looking for a seat.",
      });
    }
    if (!profile.riderSetupCompletedAt) {
      if (!profile.setupCompletedAt && !profile.homeArea) {
        throw new ForbiddenException({
          code: "RIDER_SETUP_INCOMPLETE",
          message: "Finish setup before discovering rides.",
        });
      }
      profile = await this.prisma.profile.update({
        where: { accountId },
        data: {
          riderSetupCompletedAt: new Date(),
          riderData: (profile.riderData ?? {
            commuteRoute: {
              from: profile.homeArea ?? "",
              to: profile.workArea ?? "",
            },
            pickupArea: profile.homeArea,
            dropoffArea: profile.workArea,
          }) as object,
        },
      });
    }
    return { account, profile };
  }

  hints(profile: Profile) {
    const rider = (profile.riderData ?? {}) as RiderDataShape;
    const commute = (profile.commutePrefs ?? {}) as {
      cityId?: string;
      cityName?: string;
    };
    return {
      homeArea: profile.homeArea,
      workArea: profile.workArea,
      pickupArea: rider.pickupArea ?? profile.homeArea,
      dropoffArea: rider.dropoffArea ?? profile.workArea,
      commuteRoute: rider.commuteRoute ?? {
        from: profile.homeArea ?? "",
        to: profile.workArea ?? "",
      },
      cityId: commute.cityId ?? null,
      cityName: commute.cityName ?? null,
      defaultRadiusMeters: Math.min(
        3000,
        Math.max(
          1500,
          (rider.preferences?.maxWalkMinutes ??
            rider.maxWalkMinutes ??
            20) * 80,
        ),
      ),
    };
  }

  async bootstrap(accountId: string) {
    const { profile } = await this.requireRider(accountId);
    const open = await this.prisma.rideRequest.count({
      where: {
        riderAccountId: accountId,
        status: { in: [RideRequestStatus.pending, RideRequestStatus.accepted] },
      },
    });
    const popular = await this.communityAreas.listPopular(12);
    return {
      hints: this.hints(profile),
      openRequestCount: open,
      popularAreas: popular.items,
    };
  }

  async search(accountId: string, body: DiscoverySearchDto) {
    const { profile } = await this.requireRider(accountId);
    const radius =
      body.radiusMeters ?? this.hints(profile).defaultRadiusMeters;

    // Drivers who finished setup but never saved a mapped drive → publish from corridor text.
    await backfillDriverRoutes(this.prisma);

    const routes = await this.prisma.dailyRoute.findMany({
      where: {
        status: DailyRouteStatus.active,
        accountId: { not: accountId },
        seatsAvailable: { gt: 0 },
        account: {
          profile: {
            hasVehicle: true,
            reviewStatus: ReviewStatus.approved,
          },
        },
      },
      include: {
        stops: { orderBy: { sequence: "asc" } },
        account: { include: { profile: true } },
      },
      take: 80,
    });

    const areaBoost = await this.communityAreas.popularityBoost(
      body.home,
      body.destination,
    );

    const matches = routes
      .flatMap((route) => {
        const scored = scoreRouteForRider({
          route,
          home: body.home,
          destination: body.destination,
          radiusMeters: radius,
          riderProfile: profile,
        });
        const driverProfile = route.account.profile;
        const driverData = (driverProfile?.driverData ?? {}) as DriverDataShape;
        return scored.map((stop) => {
          return {
            id: `${route.id}:${stop.stopId ?? "home"}`,
            dailyRouteId: route.id,
            stopId: stop.stopId,
            stopKind: stop.stopKind,
            stopAddress: stop.address,
            stopLat: stop.lat,
            stopLng: stop.lng,
            stopRadiusMeters: stop.radiusMeters,
            distanceMeters: stop.walkMeters,
            walkingMinutes: stop.walkMinutes,
            eta: stop.arrivalTime ?? route.homeArrivalTime,
            seatsAvailable: route.seatsAvailable,
            routeKind: route.routeKind,
            scheduleDays: route.scheduleDays,
            scheduleMode: route.scheduleMode,
            routePreview: {
              name: route.name,
              from: route.homeAddress,
              to: route.destAddress,
              destLat: route.destLat,
              destLng: route.destLng,
              homeLat: route.homeLat,
              homeLng: route.homeLng,
              distanceMeters: route.distanceMeters,
              durationSeconds: route.durationSeconds,
              encodedPolyline: route.encodedPolyline,
            },
            driver: {
              accountId: route.accountId,
              displayName: driverProfile?.displayName ?? "Member",
              avatarUrl: driverProfile?.avatarUrl ?? null,
              persona: driverProfile?.persona ?? null,
              vehicle: [driverData.color, driverData.brand, driverData.model]
                .filter(Boolean)
                .join(" "),
              vehicleType: driverData.vehicleType ?? null,
              workArea: driverProfile?.workArea ?? null,
              photos: Array.isArray(
                (driverData.vehicles as Array<{ photos?: string[] }> | undefined)?.[0]
                  ?.photos,
              )
                ? ((driverData.vehicles as Array<{ photos?: string[] }>)[0]
                    ?.photos ?? [])
                : [],
              reviewStatus: driverProfile?.reviewStatus ?? null,
              nicOnFile: Boolean(driverProfile?.nic),
            },
            scheduleMatch: stop.scheduleMatch,
            circleMatch: stop.circleMatch,
            trust: stop.trust,
            trustScore: stop.trustScore,
            factors: stop.factors.map((f) => ({
              code: f.code,
              label: f.label,
              score: Math.round(f.score),
              detail: f.detail,
            })),
            reasons: stop.reasons,
            why: stop.reasons[0] ?? "Strong overall fit for your commute",
            score: stop.score + areaBoost,
            communityAreaBoost: areaBoost,
          };
        });
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);

    let emptyHint: string | null = null;
    if (matches.length === 0) {
      emptyHint =
        routes.length === 0
          ? "No admin-approved drivers with published drives yet. Once someone finishes setup and is approved, their corridor shows here."
          : "No seats on this corridor yet. Try a wider radius, or pick the same areas the other person saved.";
    }

    return {
      radiusMeters: radius,
      home: body.home,
      destination: body.destination,
      scannedRouteCount: routes.length,
      items: matches,
      emptyHint,
    };
  }

  serializeRequest(
    req: RideRequest & {
      route: DailyRoute & { stops: RouteStop[] };
      stop: RouteStop | null;
      driver: Account & { profile: Profile | null };
    },
  ) {
    const driverData = (req.driver.profile?.driverData ??
      {}) as DriverDataShape;
    const pickup = {
      lat: req.stop?.lat ?? req.route.homeLat,
      lng: req.stop?.lng ?? req.route.homeLng,
    };
    return {
      id: req.id,
      status: req.status,
      walkMeters: req.walkMeters,
      walkMinutes: req.walkMinutes,
      note: req.note,
      createdAt: req.createdAt.toISOString(),
      updatedAt: req.updatedAt.toISOString(),
      home: {
        address: req.riderHomeAddress,
        lat: req.riderHomeLat,
        lng: req.riderHomeLng,
      },
      destination: {
        address: req.riderDestAddress,
        lat: req.riderDestLat,
        lng: req.riderDestLng,
      },
      stop: {
        id: req.stopId,
        address: req.stop?.address ?? req.route.homeAddress,
        lat: pickup.lat,
        lng: pickup.lng,
        arrivalTime:
          req.stop?.arrivalTime ?? req.route.homeArrivalTime ?? null,
      },
      route: {
        id: req.route.id,
        name: req.route.name,
        from: req.route.homeAddress,
        to: req.route.destAddress,
        seatsAvailable: req.route.seatsAvailable,
        routeKind: req.route.routeKind,
        scheduleDays: req.route.scheduleDays,
      },
      driver: {
        accountId: req.driver.id,
        displayName: req.driver.profile?.displayName ?? "Member",
        avatarUrl: req.driver.profile?.avatarUrl ?? null,
        vehicle: [driverData.color, driverData.brand, driverData.model]
          .filter(Boolean)
          .join(" "),
        persona: req.driver.profile?.persona ?? null,
        photos: Array.isArray(driverData.vehicles?.[0]?.photos)
          ? (driverData.vehicles?.[0]?.photos ?? [])
          : [],
        phoneVerified: Boolean(req.driver.phoneVerifiedAt),
        /** After accept: unlock phone when on file (verified preferred). */
        contactPhone:
          req.status === RideRequestStatus.accepted && req.driver.phoneE164
            ? req.driver.phoneE164
            : null,
      },
    };
  }

  async createRequest(accountId: string, body: CreateRideRequestDto) {
    await this.requireRider(accountId);

    const route = await this.prisma.dailyRoute.findFirst({
      where: {
        id: body.dailyRouteId,
        status: DailyRouteStatus.active,
        seatsAvailable: { gt: 0 },
      },
      include: { stops: true, account: { include: { profile: true } } },
    });
    if (!route || route.accountId === accountId) {
      throw new NotFoundException({
        code: "ROUTE_NOT_FOUND",
        message: "That daily route is no longer available.",
      });
    }

    let stop: RouteStop | null = null;
    if (body.stopId) {
      stop = route.stops.find((s) => s.id === body.stopId) ?? null;
      if (!stop || stop.kind !== RouteStopKind.pickup) {
        throw new BadRequestException({
          code: "INVALID_STOP",
          message: "Choose a valid pickup stop on this route.",
        });
      }
    }

    const existing = await this.prisma.rideRequest.findFirst({
      where: {
        riderAccountId: accountId,
        dailyRouteId: route.id,
        stopId: body.stopId ?? null,
        status: RideRequestStatus.pending,
      },
    });
    if (existing) {
      throw new BadRequestException({
        code: "REQUEST_EXISTS",
        message: "You already have a pending request for this stop.",
      });
    }

    const created = await this.prisma.rideRequest.create({
      data: {
        riderAccountId: accountId,
        driverAccountId: route.accountId,
        dailyRouteId: route.id,
        stopId: stop?.id ?? null,
        riderHomeAddress: body.home.address.trim(),
        riderHomeLat: body.home.lat,
        riderHomeLng: body.home.lng,
        riderDestAddress: body.destination.address.trim(),
        riderDestLat: body.destination.lat,
        riderDestLng: body.destination.lng,
        walkMeters: body.walkMeters,
        walkMinutes: body.walkMinutes,
        note: body.note?.trim() || null,
        status: RideRequestStatus.pending,
      },
      include: {
        route: { include: { stops: true } },
        stop: true,
        driver: { include: { profile: true } },
        rider: { include: { profile: true } },
      },
    });

    const riderName =
      created.rider.profile?.displayName?.split(" ")[0] || "Someone";
    const stopLabel =
      stop?.address?.split(",")[0] ?? route.homeAddress.split(",")[0];

    await this.prisma.appNotification.create({
      data: {
        accountId: route.accountId,
        title: "New seat request",
        body: `${riderName} wants a seat near ${stopLabel}. Open Requests to accept.`,
        kind: "seat_request",
        href: "/dashboard?tab=requests",
      },
    });

    return this.serializeRequest(created);
  }

  async listRequests(accountId: string) {
    await this.requireRider(accountId);
    const items = await this.prisma.rideRequest.findMany({
      where: { riderAccountId: accountId },
      include: {
        route: { include: { stops: true } },
        stop: true,
        driver: { include: { profile: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    });
    return { items: items.map((r) => this.serializeRequest(r)) };
  }

  async getRequest(accountId: string, id: string) {
    await this.requireRider(accountId);
    const req = await this.prisma.rideRequest.findFirst({
      where: { id, riderAccountId: accountId },
      include: {
        route: { include: { stops: true } },
        stop: true,
        driver: { include: { profile: true } },
      },
    });
    if (!req) {
      throw new NotFoundException({
        code: "REQUEST_NOT_FOUND",
        message: "Request not found.",
      });
    }
    return this.serializeRequest(req);
  }

  async cancelRequest(accountId: string, id: string) {
    await this.requireRider(accountId);
    const req = await this.prisma.rideRequest.findFirst({
      where: { id, riderAccountId: accountId },
    });
    if (!req) {
      throw new NotFoundException({
        code: "REQUEST_NOT_FOUND",
        message: "Request not found.",
      });
    }
    if (req.status !== RideRequestStatus.pending) {
      throw new BadRequestException({
        code: "REQUEST_NOT_CANCELLABLE",
        message: "Only pending requests can be cancelled.",
      });
    }
    const updated = await this.prisma.rideRequest.update({
      where: { id },
      data: { status: RideRequestStatus.cancelled },
      include: {
        route: { include: { stops: true } },
        stop: true,
        driver: { include: { profile: true } },
      },
    });
    return this.serializeRequest(updated);
  }
}
