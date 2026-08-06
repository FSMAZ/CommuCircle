import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  CommuteTripStatus,
  DailyRouteStatus,
  RideRequestStatus,
  type DailyRoute,
  type Profile,
  type RideRequest,
  type RouteStop,
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { haversineMeters } from "../discovery/geo";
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
const NEARBY_RADIUS_M = 2500;

@Injectable()
export class RiderDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private todayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  private todayLabel() {
    return DAY_LABELS[new Date().getUTCDay()]!;
  }

  async requireRider(accountId: string) {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: accountId },
      include: { profile: true },
    });
    let profile = account.profile;
    if (!profile || profile.hasVehicle !== false) {
      throw new ForbiddenException({
        code: "NOT_A_RIDER",
        message: "This dashboard is for members looking for a seat.",
      });
    }
    // Product onboarding is enough: heal legacy riders missing riderSetupCompletedAt.
    if (!profile.riderSetupCompletedAt) {
      if (!profile.setupCompletedAt && !profile.homeArea) {
        throw new ForbiddenException({
          code: "RIDER_SETUP_INCOMPLETE",
          message: "Finish setup first.",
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
      req.status === RideRequestStatus.accepted &&
      req.driver.phoneVerifiedAt &&
      req.driver.phoneE164
        ? req.driver.phoneE164
        : null;

    return {
      requestId: req.id,
      status: req.status,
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
      where: { accountId },
      orderBy: { updatedAt: "desc" },
      take: 20,
    });

    const notifications = await this.prisma.appNotification.findMany({
      where: { accountId },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    // Nearby routes running today near rider home (today’s ride or recent history)
    const homeLat =
      todayRide?.home.lat ?? history[0]?.riderHomeLat ?? null;
    const homeLng =
      todayRide?.home.lng ?? history[0]?.riderHomeLng ?? null;

    let nearbyRoutes: Array<{
      id: string;
      name: string | null;
      from: string;
      to: string;
      seatsAvailable: number;
      scheduleDays: string[];
      distanceMeters: number | null;
      driverName: string;
    }> = [];

    if (homeLat != null && homeLng != null) {
      const candidates = await this.prisma.dailyRoute.findMany({
        where: {
          status: DailyRouteStatus.active,
          accountId: { not: accountId },
          seatsAvailable: { gt: 0 },
        },
        include: { account: { include: { profile: true } } },
        take: 40,
      });
      nearbyRoutes = candidates
        .filter((r) => r.scheduleDays.includes(day))
        .map((r) => {
          const d = Math.round(
            haversineMeters(
              { lat: homeLat, lng: homeLng },
              { lat: r.homeLat, lng: r.homeLng },
            ),
          );
          return {
            id: r.id,
            name: r.name,
            from: r.homeAddress,
            to: r.destAddress,
            seatsAvailable: r.seatsAvailable,
            scheduleDays: r.scheduleDays,
            distanceMeters: d,
            driverName: r.account.profile?.displayName ?? "Member",
          };
        })
        .filter((r) => (r.distanceMeters ?? 99999) <= NEARBY_RADIUS_M)
        .sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0))
        .slice(0, 8);
    }

    // Seed a helpful notification once if empty and they have a pending/accepted ride
    if (notifications.length === 0 && todayRide) {
      const seeded = await this.prisma.appNotification.create({
        data: {
          accountId,
          title:
            todayRide.status === "accepted"
              ? "Seat confirmed"
              : "Request pending",
          body:
            todayRide.status === "accepted"
              ? `Meet at ${todayRide.pickup.address.split(",")[0]}${todayRide.driverEta ? ` by ${todayRide.driverEta}` : ""}.`
              : "Someone sharing seats will respond soon. We’ll notify you here.",
          kind: todayRide.status === "accepted" ? "ride" : "info",
          href: "/join",
        },
      });
      notifications.unshift(seeded);
    }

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
    await this.requireRider(accountId);
    const created = await this.prisma.riderSavedRoute.create({
      data: {
        accountId,
        name: body.name?.trim() || null,
        homeAddress: body.home.address.trim(),
        homeLat: body.home.lat,
        homeLng: body.home.lng,
        destAddress: body.destination.address.trim(),
        destLat: body.destination.lat,
        destLng: body.destination.lng,
      },
    });
    return {
      id: created.id,
      name: created.name,
      home: {
        address: created.homeAddress,
        lat: created.homeLat,
        lng: created.homeLng,
      },
      destination: {
        address: created.destAddress,
        lat: created.destLat,
        lng: created.destLng,
      },
    };
  }

  async deleteSavedRoute(accountId: string, id: string) {
    await this.requireRider(accountId);
    const existing = await this.prisma.riderSavedRoute.findFirst({
      where: { id, accountId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: "SAVED_ROUTE_NOT_FOUND",
        message: "Saved route not found.",
      });
    }
    await this.prisma.riderSavedRoute.delete({ where: { id } });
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
}
