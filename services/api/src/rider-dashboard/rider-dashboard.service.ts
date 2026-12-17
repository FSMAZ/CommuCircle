import { workIdentity } from "../common/profile";
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  CommuteTripStatus,
  DailyRouteStatus,
  ReviewStatus,
  RideRequestStatus,
  RouteOwnerRole,
  type DailyRoute,
  type Profile,
  type RideRequest,
  type RouteStop,
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { ensureRiderProfile } from "../common/ensure-rider";
import { requireRiderProfile } from "../common/route-ownership";
import { NotificationService } from "../notifications/notification.service";
import { NotificationEventType } from "../notifications/notification.types";
import { scoreRouteForRider } from "../discovery/matching-engine";
import { resolveRiderCorridor } from "../discovery/structured-corridor";
import { toPublicRideRequestStatus } from "../discovery/ride-request-policy";
import { BlocksService } from "../blocks/blocks.service";
import {
  CreateSavedRouteDto,
} from "./rider-dashboard.dto";

type DriverDataShape = {
  vehicleType?: string;
  brand?: string;
  model?: string;
  color?: string;
};

type RiderDataShape = {
  pickupArea?: string;
  dropoffArea?: string;
  commuteRoute?: { from?: string; to?: string } | null;
};

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

@Injectable()
export class RiderDashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
    private readonly blocks: BlocksService,
  ) {}

  private todayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  private todayLabel() {
    return DAY_LABELS[new Date().getUTCDay()]!;
  }

  async requireRider(accountId: string) {
    return ensureRiderProfile(this.prisma, accountId);
  }

  serializeRide(
    req: RideRequest & {
      route: DailyRoute & { stops: RouteStop[] };
      stop: RouteStop | null;
      driver: {
        id: string;
        phoneE164?: string | null;
        phoneVerifiedAt?: Date | null;
        profile: Profile | null;
      };
    },
    tripStatus: CommuteTripStatus | null,
  ) {
    const driverData = (req.driver.profile?.driverData ??
      {}) as DriverDataShape;
    const pickup = {
      id: req.stopId,
      address: req.stop?.address ?? req.route.homeAddress,
      lat: req.stop?.lat ?? req.route.homeLat,
      lng: req.stop?.lng ?? req.route.homeLng,
      arrivalTime: req.stop?.arrivalTime ?? req.route.homeArrivalTime,
    };
    const contactPhone =
      req.status === RideRequestStatus.accepted ? req.driver.phoneE164 : null;

    return {
      requestId: req.id,
      status: toPublicRideRequestStatus(req.status),
      walkMeters: req.walkMeters,
      walkMinutes: req.walkMinutes,
      pickup,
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
      driverEta: pickup.arrivalTime,
      driverTripStatus: tripStatus,
      route: {
        id: req.route.id,
        name: req.route.name,
        from: req.route.homeAddress,
        to: req.route.destAddress,
        encodedPolyline: req.route.encodedPolyline,
        scheduleDays: req.route.scheduleDays,
      },
      driver: {
        accountId: req.driver.id,
        displayName: req.driver.profile?.displayName ?? "Member",
        avatarUrl: req.driver.profile?.avatarUrl ?? null,
        persona: req.driver.profile?.persona ?? null,
        vehicle: [driverData.color, driverData.brand, driverData.model]
          .filter(Boolean)
          .join(" "),
        vehicleType: driverData.vehicleType ?? null,
        workArea: req.driver.profile?.workArea ?? null,
        ...workIdentity(req.driver.profile?.commutePrefs),
        phoneVerified: Boolean(req.driver.phoneVerifiedAt),
        contactPhone,
      },
      createdAt: req.createdAt.toISOString(),
    };
  }

  async getDashboard(accountId: string) {
    const { profile } = await this.requireRider(accountId);
    const serviceDate = this.todayKey();
    const day = this.todayLabel();
    const riderData = (profile.riderData ?? {}) as RiderDataShape;

    const openRequests = await this.prisma.rideRequest.findMany({
      where: {
        riderAccountId: accountId,
        status: {
          in: [RideRequestStatus.pending, RideRequestStatus.accepted],
        },
      },
      include: {
        route: { include: { stops: true } },
        stop: true,
        driver: { include: { profile: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    // Prefer accepted ride whose driver has an active/paused trip today
    let todayRide = null as ReturnType<typeof this.serializeRide> | null;
    let tripStatus: CommuteTripStatus | null = null;

    for (const req of openRequests) {
      const trip = await this.prisma.commuteTrip.findFirst({
        where: {
          accountId: req.driverAccountId,
          dailyRouteId: req.dailyRouteId,
          serviceDate,
          status: {
            in: [CommuteTripStatus.active, CommuteTripStatus.paused],
          },
        },
        orderBy: { startedAt: "desc" },
      });
      if (req.status === RideRequestStatus.accepted) {
        tripStatus = trip?.status ?? null;
        todayRide = this.serializeRide(req, tripStatus);
        if (trip) break;
      }
    }

    if (!todayRide && openRequests[0]) {
      const req = openRequests[0]!;
      const trip = await this.prisma.commuteTrip.findFirst({
        where: {
          accountId: req.driverAccountId,
          dailyRouteId: req.dailyRouteId,
          serviceDate,
        },
        orderBy: { startedAt: "desc" },
      });
      todayRide = this.serializeRide(req, trip?.status ?? null);
    }

    const history = await this.prisma.rideRequest.findMany({
      where: {
        riderAccountId: accountId,
        status: {
          in: [
            RideRequestStatus.accepted,
            RideRequestStatus.declined,
            RideRequestStatus.cancelled,
          ],
        },
      },
      include: {
        route: { include: { stops: true } },
        stop: true,
        driver: { include: { profile: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 30,
    });

    const favorites = await this.prisma.favoriteDriver.findMany({
      where: { riderAccountId: accountId },
      include: {
        driver: { include: { profile: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    const savedRoutes = await this.prisma.riderSavedRoute.findMany({
      where: {
        accountId,
        commuteRoute: { status: DailyRouteStatus.active },
      },
      include: { commuteRoute: true },
      orderBy: { updatedAt: "desc" },
      take: 20,
    });

    const primarySaved = savedRoutes[0] ?? null;
    const corridor = resolveRiderCorridor(
      profile,
      primarySaved
        ? {
            homeAddress: primarySaved.homeAddress,
            homeLat: primarySaved.homeLat,
            homeLng: primarySaved.homeLng,
            destAddress: primarySaved.destAddress,
            destLat: primarySaved.destLat,
            destLng: primarySaved.destLng,
          }
        : null,
    );

    const blockedIds = await this.blocks.blockedPeerIds(accountId);
    const defaultRadius = Math.min(
      3000,
      Math.max(
        1500,
        (((profile.riderData ?? {}) as RiderDataShape & {
          maxWalkMinutes?: number;
          preferences?: { maxWalkMinutes?: number };
        }).preferences?.maxWalkMinutes ?? 20) * 80,
      ),
    );

    let matchedRoutes: Array<{
      id: string;
      dailyRouteId: string;
      stopId: string | null;
      score: number;
      walkMeters: number;
      walkMinutes: number;
      eta: string | null;
      from: string;
      to: string;
      seatsAvailable: number;
      scheduleDays: string[];
      driverName: string;
      driverAccountId: string;
      reasons: string[];
    }> = [];

    if (corridor) {
      const candidates = await this.prisma.dailyRoute.findMany({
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
        take: 60,
      });

      matchedRoutes = candidates
        .filter((r) => !blockedIds.has(r.accountId))
        .flatMap((route) => {
          const scored = scoreRouteForRider({
            route,
            home: corridor.home,
            destination: corridor.destination,
            radiusMeters: defaultRadius,
            riderProfile: profile,
          });
          const best = scored[0];
          if (!best) return [];
          return [
            {
              id: `${route.id}:${best.stopId ?? "home"}`,
              dailyRouteId: route.id,
              stopId: best.stopId,
              score: best.score,
              walkMeters: best.walkMeters,
              walkMinutes: best.walkMinutes,
              eta: best.arrivalTime ?? route.homeArrivalTime,
              from: route.homeAddress,
              to: route.destAddress,
              seatsAvailable: route.seatsAvailable,
              scheduleDays: route.scheduleDays,
              driverName: route.account.profile?.displayName ?? "Member",
              driverAccountId: route.accountId,
              reasons: best.reasons,
            },
          ];
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 8);
    }

    const notifications = await this.prisma.appNotification.findMany({
      where: { accountId },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    // Legacy nearby list — prefer structured matchedRoutes when present.
    const nearbyRoutes = matchedRoutes.map((m) => ({
      id: m.dailyRouteId,
      name: null as string | null,
      from: m.from,
      to: m.to,
      seatsAvailable: m.seatsAvailable,
      scheduleDays: m.scheduleDays,
      distanceMeters: m.walkMeters,
      driverName: m.driverName,
    }));

    const unreadCount = notifications.filter((n) => !n.readAt).length;

    return {
      rider: {
        displayName: profile.displayName,
        avatarUrl: profile.avatarUrl,
        homeArea: profile.homeArea,
        workArea: profile.workArea,
        hints: {
          pickupArea: riderData.pickupArea ?? profile.homeArea,
          dropoffArea: riderData.dropoffArea ?? profile.workArea,
        },
      },
      commuteRoute: corridor
        ? {
            home: corridor.home,
            destination: corridor.destination,
            source: corridor.source,
            homeStructured: corridor.homeStructured,
            destinationStructured: corridor.destinationStructured,
          }
        : null,
      openRequests: openRequests.map((r) => this.serializeRide(r, null)),
      matchedRoutes,
      serviceDate,
      dayLabel: day,
      todayRide,
      nextPickup: todayRide
        ? {
            address: todayRide.pickup.address,
            lat: todayRide.pickup.lat,
            lng: todayRide.pickup.lng,
            arrivalTime: todayRide.pickup.arrivalTime,
            walkMeters: todayRide.walkMeters,
            walkMinutes: todayRide.walkMinutes,
            instruction: `Walk about ${todayRide.walkMinutes} min (${todayRide.walkMeters} m) to your pickup.`,
          }
        : null,
      driverEta: todayRide?.driverEta ?? null,
      driverTripStatus: todayRide?.driverTripStatus ?? null,
      savedRoutes: savedRoutes.map((s) => ({
        id: s.id,
        commuteRouteId: s.commuteRouteId,
        ownerRole: "RIDER" as const,
        name: s.name,
        home: {
          address: s.homeAddress,
          lat: s.homeLat,
          lng: s.homeLng,
        },
        destination: {
          address: s.destAddress,
          lat: s.destLat,
          lng: s.destLng,
        },
      })),
      favoriteDrivers: favorites.map((f) => {
        const dd = (f.driver.profile?.driverData ?? {}) as DriverDataShape;
        return {
          accountId: f.driverAccountId,
          displayName: f.driver.profile?.displayName ?? "Member",
          avatarUrl: f.driver.profile?.avatarUrl ?? null,
          vehicle: [dd.color, dd.brand, dd.model].filter(Boolean).join(" "),
        };
      }),
      rideHistory: history.map((r) => this.serializeRide(r, null)),
      nearbyRoutes,
      notifications: notifications.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        kind: n.kind,
        href: n.href,
        read: Boolean(n.readAt),
        createdAt: n.createdAt.toISOString(),
      })),
      unreadNotifications: unreadCount,
    };
  }

  async saveRoute(accountId: string, body: CreateSavedRouteDto) {
    await requireRiderProfile(this.prisma, accountId);
    const created = await this.prisma.commuteRoute.create({
      data: {
        accountId,
        ownerRole: RouteOwnerRole.RIDER,
        status: DailyRouteStatus.active,
        riderSavedRoute: {
          create: {
            accountId,
            name: body.name?.trim() || null,
            homeAddress: body.home.address.trim(),
            homeLat: body.home.lat,
            homeLng: body.home.lng,
            destAddress: body.destination.address.trim(),
            destLat: body.destination.lat,
            destLng: body.destination.lng,
          },
        },
      },
      include: { riderSavedRoute: true },
    });
    const saved = created.riderSavedRoute!;
    return {
      id: saved.id,
      commuteRouteId: created.id,
      ownerRole: "RIDER" as const,
      name: saved.name,
      home: {
        address: saved.homeAddress,
        lat: saved.homeLat,
        lng: saved.homeLng,
      },
      destination: {
        address: saved.destAddress,
        lat: saved.destLat,
        lng: saved.destLng,
      },
    };
  }

  async deleteSavedRoute(accountId: string, id: string) {
    await requireRiderProfile(this.prisma, accountId);
    const existing = await this.prisma.riderSavedRoute.findFirst({
      where: { id, accountId },
      select: { commuteRouteId: true },
    });
    if (!existing) {
      throw new NotFoundException({
        code: "SAVED_ROUTE_NOT_FOUND",
        message: "Saved route not found.",
      });
    }
    await this.prisma.commuteRoute.delete({
      where: { id: existing.commuteRouteId },
    });
    return { message: "Saved route removed." };
  }

  async addFavorite(accountId: string, driverAccountId: string) {
    await this.requireRider(accountId);
    if (driverAccountId === accountId) {
      throw new BadRequestException({
        code: "INVALID_FAVORITE",
        message: "You can’t favorite yourself.",
      });
    }
    const driver = await this.prisma.profile.findFirst({
      where: { accountId: driverAccountId, hasVehicle: true },
    });
    if (!driver) {
      throw new NotFoundException({
        code: "DRIVER_NOT_FOUND",
        message: "That car profile was not found.",
      });
    }
    await this.prisma.favoriteDriver.upsert({
      where: {
        riderAccountId_driverAccountId: {
          riderAccountId: accountId,
          driverAccountId,
        },
      },
      create: { riderAccountId: accountId, driverAccountId },
      update: {},
    });
    return { message: "Saved to your favorites." };
  }

  async removeFavorite(accountId: string, driverAccountId: string) {
    await this.requireRider(accountId);
    await this.prisma.favoriteDriver.deleteMany({
      where: { riderAccountId: accountId, driverAccountId },
    });
    return { message: "Removed from favorites." };
  }

  async markNotificationRead(accountId: string, id: string) {
    await this.requireRider(accountId);
    const n = await this.prisma.appNotification.findFirst({
      where: { id, accountId },
    });
    if (!n) {
      throw new NotFoundException({
        code: "NOTIFICATION_NOT_FOUND",
        message: "Notification not found.",
      });
    }
    const updated = await this.prisma.appNotification.update({
      where: { id },
      data: { readAt: new Date() },
    });
    return {
      id: updated.id,
      read: true,
    };
  }

  async markAllNotificationsRead(accountId: string) {
    await this.requireRider(accountId);
    await this.prisma.appNotification.updateMany({
      where: { accountId, readAt: null },
      data: { readAt: new Date() },
    });
    return { message: "All notifications marked read." };
  }

  async createReview(
    accountId: string,
    input: { rideRequestId: string; rating: number; body?: string },
  ) {
    await this.requireRider(accountId);
    const req = await this.prisma.rideRequest.findFirst({
      where: {
        id: input.rideRequestId,
        riderAccountId: accountId,
        status: RideRequestStatus.accepted,
      },
    });
    if (!req) {
      throw new NotFoundException({
        code: "REQUEST_NOT_FOUND",
        message: "Accepted ride not found.",
      });
    }
    const finished = await this.prisma.commuteTrip.findFirst({
      where: {
        dailyRouteId: req.dailyRouteId,
        status: CommuteTripStatus.finished,
        finishedAt: { gte: req.createdAt },
      },
      select: { id: true },
    });
    if (!finished) {
      throw new BadRequestException({
        code: "REVIEW_NOT_ELIGIBLE",
        message: "Reviews open after that trip is finished.",
      });
    }
    const existing = await this.prisma.commuteReview.findUnique({
      where: {
        authorAccountId_rideRequestId: {
          authorAccountId: accountId,
          rideRequestId: req.id,
        },
      },
    });
    if (existing) {
      throw new BadRequestException({
        code: "ALREADY_REVIEWED",
        message: "You already reviewed this person for this ride.",
      });
    }
    const review = await this.prisma.commuteReview.create({
      data: {
        authorAccountId: accountId,
        subjectAccountId: req.driverAccountId,
        rideRequestId: req.id,
        rating: input.rating,
        body: input.body?.trim() || null,
      },
    });
    await this.notifications.publish({
      accountId: req.driverAccountId,
      type: NotificationEventType.ACCOUNT_UPDATED,
      idempotencyKey: `ACCOUNT_UPDATED:review:${review.id}`,
      referenceType: "review",
      referenceId: review.id,
    });
    return {
      id: review.id,
      rating: review.rating,
      body: review.body,
      createdAt: review.createdAt.toISOString(),
    };
  }
}
