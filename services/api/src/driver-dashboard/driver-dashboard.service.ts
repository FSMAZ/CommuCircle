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
  type Account,
  type CommuteTrip,
  type DailyRoute,
  type Profile,
  type RideRequest,
  type RouteStop,
} from "@prisma/client";
import { ensureDefaultDailyRoute } from "../daily-routes/ensure-default-route";
import { PrismaService } from "../prisma/prisma.service";
import { ChatService } from "../chat/chat.service";

type RiderAccount = Pick<Account, "id" | "phoneE164" | "phoneVerifiedAt"> & {
  profile: Profile | null;
};

type Reputation = {
  ratingAvg: number | null;
  reviewCount: number;
};

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

@Injectable()
export class DriverDashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chat: ChatService,
  ) {}

  private todayKey(date = new Date()) {
    return date.toISOString().slice(0, 10);
  }

  private todayLabel(date = new Date()) {
    return DAY_LABELS[date.getUTCDay()]!;
  }

  async requireDriver(accountId: string) {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: accountId },
      include: { profile: true },
    });
    const profile = account.profile;
    if (!profile || profile.hasVehicle !== true) {
      throw new ForbiddenException({
        code: "NOT_A_DRIVER",
        message: "This dashboard is for members sharing a car.",
      });
    }
    return profile;
  }

  /** Car photos / NIC / details setup must be done before trips & matching actions. */
  async requireDriverReady(accountId: string) {
    const profile = await this.requireDriver(accountId);
    if (!profile.driverSetupCompletedAt && !profile.detailsSetupCompletedAt) {
      throw new ForbiddenException({
        code: "DRIVER_SETUP_INCOMPLETE",
        message: "Finish your car profile first.",
      });
    }
    return profile;
  }

  isApproved(profile: Profile) {
    return profile.reviewStatus === ReviewStatus.approved;
  }

  serializeRoute(route: DailyRoute & { stops: RouteStop[] }) {
    return {
      id: route.id,
      name: route.name,
      home: {
        address: route.homeAddress,
        lat: route.homeLat,
        lng: route.homeLng,
        arrivalTime: route.homeArrivalTime,
        radiusMeters: route.homeRadiusMeters,
      },
      destination: {
        address: route.destAddress,
        lat: route.destLat,
        lng: route.destLng,
        arrivalTime: route.destArrivalTime,
        radiusMeters: route.destRadiusMeters,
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
          arrivalTime: s.arrivalTime,
          radiusMeters: s.radiusMeters,
          optional: s.optional,
        })),
      seatsAvailable: route.seatsAvailable,
      routeKind: route.routeKind,
      scheduleMode: route.scheduleMode,
      scheduleDays: route.scheduleDays,
      encodedPolyline: route.encodedPolyline,
      distanceMeters: route.distanceMeters,
      durationSeconds: route.durationSeconds,
      runsToday: route.scheduleDays.includes(this.todayLabel()),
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
      }>;
      days?: string[];
      leaveAfter?: string;
    };
    const fromSchedules = (commute.fixedSchedules ?? [])
      .filter((s) => s.from?.trim() && s.to?.trim())
      .map((s, index) => ({
        id: s.id ?? `fixed-${index}`,
        label: s.label?.trim() || s.category || "Fixed schedule",
        from: s.from!.trim(),
        to: s.to!.trim(),
        days: s.days?.length ? s.days : ["Mon", "Tue", "Wed", "Thu", "Fri"],
        leaveAfter: s.leaveAfter ?? commute.leaveAfter ?? "08:00",
      }));
    if (fromSchedules.length) return fromSchedules;
    if (profile.homeArea?.trim() && profile.workArea?.trim()) {
      return [
        {
          id: "profile-corridor",
          label: "Your usual commute",
          from: profile.homeArea.trim(),
          to: profile.workArea.trim(),
          days: commute.days?.length
            ? commute.days
            : ["Mon", "Tue", "Wed", "Thu", "Fri"],
          leaveAfter: commute.leaveAfter ?? "08:00",
        },
      ];
    }
    return [];
  }

  serializeTrip(trip: CommuteTrip) {
    return {
      id: trip.id,
      dailyRouteId: trip.dailyRouteId,
      serviceDate: trip.serviceDate,
      status: trip.status,
      startedAt: trip.startedAt.toISOString(),
      pausedAt: trip.pausedAt?.toISOString() ?? null,
      finishedAt: trip.finishedAt?.toISOString() ?? null,
    };
  }

  /** Phone after accept when on file — for one-tap coordination. */
  private contactPhone(account: {
    phoneE164: string | null;
    phoneVerifiedAt: Date | null;
  }, status: RideRequestStatus) {
    if (status !== RideRequestStatus.accepted) return null;
    return account.phoneE164;
  }

  private async reputationFor(accountIds: string[]) {
    const unique = [...new Set(accountIds.filter(Boolean))];
    const map = new Map<string, Reputation>();
    if (!unique.length) return map;

    const grouped = await this.prisma.commuteReview.groupBy({
      by: ["subjectAccountId"],
      where: { subjectAccountId: { in: unique } },
      _avg: { rating: true },
      _count: { _all: true },
    });

    for (const id of unique) {
      map.set(id, { ratingAvg: null, reviewCount: 0 });
    }
    for (const row of grouped) {
      map.set(row.subjectAccountId, {
        ratingAvg:
          row._avg.rating != null
            ? Math.round(row._avg.rating * 10) / 10
            : null,
        reviewCount: row._count._all,
      });
    }
    return map;
  }

  serializeRequest(
    req: RideRequest & {
      rider: RiderAccount;
      stop: RouteStop | null;
      route: DailyRoute;
    },
    reputation?: Reputation,
    alreadyReviewed?: boolean,
  ) {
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
      alreadyReviewed: Boolean(alreadyReviewed),
      rider: {
        accountId: req.rider.id,
        displayName: req.rider.profile?.displayName ?? "Member",
        avatarUrl: req.rider.profile?.avatarUrl ?? null,
        persona: req.rider.profile?.persona ?? null,
        homeArea: req.rider.profile?.homeArea ?? null,
        workArea: req.rider.profile?.workArea ?? null,
        phoneVerified: Boolean(req.rider.phoneVerifiedAt),
        /** Only present when request is accepted and phone is verified. */
        contactPhone: this.contactPhone(req.rider, req.status),
        ratingAvg: reputation?.ratingAvg ?? null,
        reviewCount: reputation?.reviewCount ?? 0,
      },
      stop: {
        id: req.stopId,
        address: req.stop?.address ?? req.route.homeAddress,
        lat: pickup.lat,
        lng: pickup.lng,
        arrivalTime: req.stop?.arrivalTime ?? req.route.homeArrivalTime,
      },
      riderHome: {
        address: req.riderHomeAddress,
        lat: req.riderHomeLat,
        lng: req.riderHomeLng,
      },
      riderDestination: {
        address: req.riderDestAddress,
        lat: req.riderDestLat,
        lng: req.riderDestLng,
      },
      dailyRouteId: req.dailyRouteId,
    };
  }

  async getDashboard(accountId: string) {
    const profile = await this.requireDriver(accountId);
    const serviceDate = this.todayKey();
    const day = this.todayLabel();

    await ensureDefaultDailyRoute(this.prisma, accountId, profile);

    const routes = await this.prisma.dailyRoute.findMany({
      where: { accountId, status: DailyRouteStatus.active },
      include: { stops: true },
      orderBy: { updatedAt: "desc" },
    });

    const todaysRoutes = routes.filter((r) => r.scheduleDays.includes(day));
    const primary =
      todaysRoutes[0] ?? routes[0] ?? null;

    const openTrip = await this.prisma.commuteTrip.findFirst({
      where: {
        accountId,
        serviceDate,
        status: { in: [CommuteTripStatus.active, CommuteTripStatus.paused] },
      },
      orderBy: { startedAt: "desc" },
    });

    const activeRouteId = openTrip?.dailyRouteId ?? primary?.id ?? null;
    const activeRoute =
      routes.find((r) => r.id === activeRouteId) ?? primary;

    const requestInclude = {
      rider: {
        select: {
          id: true,
          phoneE164: true,
          phoneVerifiedAt: true,
          profile: true,
        },
      },
      stop: true,
      route: true,
    } as const;

    // All open requests for this driver (any of their routes)
    const requests = await this.prisma.rideRequest.findMany({
      where: {
        driverAccountId: accountId,
        status: {
          in: [RideRequestStatus.pending, RideRequestStatus.accepted],
        },
      },
      include: requestInclude,
      orderBy: { createdAt: "desc" },
    });

    const pending = requests.filter((r) => r.status === RideRequestStatus.pending);
    const accepted = requests.filter(
      (r) => r.status === RideRequestStatus.accepted,
    );
    const todayAccepted = activeRoute
      ? accepted.filter((r) => r.dailyRouteId === activeRoute.id)
      : accepted;

    const history = await this.prisma.commuteTrip.findMany({
      where: { accountId, status: CommuteTripStatus.finished },
      include: { route: { include: { stops: true } } },
      orderBy: { finishedAt: "desc" },
      take: 20,
    });

    const routeStatus = openTrip
      ? openTrip.status
      : activeRoute
        ? "ready"
        : "no_route";

    const riderIds = requests.map((r) => r.rider.id);
    const reputations = await this.reputationFor([accountId, ...riderIds]);

    const myReviewsWritten = await this.prisma.commuteReview.findMany({
      where: { authorAccountId: accountId },
      select: { rideRequestId: true },
    });
    const reviewedRequestIds = new Set(
      myReviewsWritten.map((r) => r.rideRequestId),
    );

    const reviewsAboutMe = await this.prisma.commuteReview.findMany({
      where: { subjectAccountId: accountId },
      include: {
        author: { include: { profile: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    const myRep = reputations.get(accountId) ?? {
      ratingAvg: null,
      reviewCount: 0,
    };

    const notifications = await this.prisma.appNotification.findMany({
      where: { accountId },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    return {
      driver: {
        displayName: profile.displayName,
        avatarUrl: profile.avatarUrl,
        ratingAvg: myRep.ratingAvg,
        reviewCount: myRep.reviewCount,
        reviewStatus: profile.reviewStatus,
        reviewNote: profile.reviewNote,
        reviewedAt: profile.reviewedAt?.toISOString() ?? null,
        approved: this.isApproved(profile),
      },
      serviceDate,
      dayLabel: day,
      routeStatus,
      todayRoute: activeRoute ? this.serializeRoute(activeRoute) : null,
      todayStops: activeRoute
        ? this.serializeRoute(activeRoute).stops
        : [],
      trip: openTrip ? this.serializeTrip(openTrip) : null,
      pendingRequests: pending.map((r) =>
        this.serializeRequest(
          r,
          reputations.get(r.rider.id),
          reviewedRequestIds.has(r.id),
        ),
      ),
      acceptedRiders: accepted.map((r) =>
        this.serializeRequest(
          r,
          reputations.get(r.rider.id),
          reviewedRequestIds.has(r.id),
        ),
      ),
      recurringRoutes: routes.map((r) => this.serializeRoute(r)),
      tripHistory: history.map((t) => ({
        ...this.serializeTrip(t),
        route: this.serializeRoute(t.route),
      })),
      reviews: reviewsAboutMe.map((r) => ({
        id: r.id,
        rating: r.rating,
        body: r.body,
        createdAt: r.createdAt.toISOString(),
        author: {
          displayName: r.author.profile?.displayName ?? "Member",
          avatarUrl: r.author.profile?.avatarUrl ?? null,
          persona: r.author.profile?.persona ?? null,
        },
      })),
      notifications: notifications.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        kind: n.kind,
        href: n.href,
        readAt: n.readAt?.toISOString() ?? null,
        createdAt: n.createdAt.toISOString(),
      })),
      seatsAvailable: activeRoute?.seatsAvailable ?? 0,
      seatsTaken: todayAccepted.length,
      scheduleSuggestions: this.scheduleSuggestions(profile),
    };
  }

  async markNotificationRead(accountId: string, id: string) {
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
      data: { readAt: n.readAt ?? new Date() },
    });
    return {
      id: updated.id,
      readAt: updated.readAt?.toISOString() ?? null,
    };
  }

  async createReview(
    accountId: string,
    input: { rideRequestId: string; rating: number; body?: string },
  ) {
    await this.requireDriverReady(accountId);

    const req = await this.prisma.rideRequest.findFirst({
      where: {
        id: input.rideRequestId,
        driverAccountId: accountId,
        status: RideRequestStatus.accepted,
      },
    });
    if (!req) {
      throw new NotFoundException({
        code: "REQUEST_NOT_FOUND",
        message: "Accepted ride not found.",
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
        subjectAccountId: req.riderAccountId,
        rideRequestId: req.id,
        rating: input.rating,
        body: input.body?.trim() || null,
      },
      include: {
        subject: { include: { profile: true } },
      },
    });

    await this.prisma.appNotification.create({
      data: {
        accountId: req.riderAccountId,
        title: "New review",
        body: `Someone who shared seats rated you ${input.rating}/5.`,
        kind: "review",
        href: "/join",
      },
    });

    return {
      id: review.id,
      rating: review.rating,
      body: review.body,
      createdAt: review.createdAt.toISOString(),
      subject: {
        displayName: review.subject.profile?.displayName ?? "Member",
      },
    };
  }

  async startTrip(accountId: string, dailyRouteId: string) {
    await this.requireDriverReady(accountId);
    const serviceDate = this.todayKey();

    const route = await this.prisma.dailyRoute.findFirst({
      where: {
        id: dailyRouteId,
        accountId,
        status: DailyRouteStatus.active,
      },
    });
    if (!route) {
      throw new NotFoundException({
        code: "ROUTE_NOT_FOUND",
        message: "Daily route not found.",
      });
    }

    const existingOpen = await this.prisma.commuteTrip.findFirst({
      where: {
        accountId,
        serviceDate,
        status: { in: [CommuteTripStatus.active, CommuteTripStatus.paused] },
      },
    });
    if (existingOpen) {
      throw new BadRequestException({
        code: "TRIP_ALREADY_OPEN",
        message: "You already have an open trip today. Finish it first.",
      });
    }

    const existingSame = await this.prisma.commuteTrip.findUnique({
      where: {
        accountId_dailyRouteId_serviceDate: {
          accountId,
          dailyRouteId,
          serviceDate,
        },
      },
    });
    if (existingSame?.status === CommuteTripStatus.finished) {
      throw new BadRequestException({
        code: "TRIP_ALREADY_FINISHED",
        message: "This route was already finished today.",
      });
    }

    const trip = await this.prisma.commuteTrip.create({
      data: {
        accountId,
        dailyRouteId,
        serviceDate,
        status: CommuteTripStatus.active,
        startedAt: new Date(),
      },
    });

    return this.serializeTrip(trip);
  }

  async pauseTrip(accountId: string, tripId: string) {
    await this.requireDriverReady(accountId);
    const trip = await this.prisma.commuteTrip.findFirst({
      where: { id: tripId, accountId },
    });
    if (!trip) {
      throw new NotFoundException({
        code: "TRIP_NOT_FOUND",
        message: "Trip not found.",
      });
    }
    if (trip.status !== CommuteTripStatus.active) {
      throw new BadRequestException({
        code: "TRIP_NOT_ACTIVE",
        message: "Only an active trip can be paused.",
      });
    }
    const updated = await this.prisma.commuteTrip.update({
      where: { id: tripId },
      data: { status: CommuteTripStatus.paused, pausedAt: new Date() },
    });
    return this.serializeTrip(updated);
  }

  async resumeTrip(accountId: string, tripId: string) {
    await this.requireDriverReady(accountId);
    const trip = await this.prisma.commuteTrip.findFirst({
      where: { id: tripId, accountId },
    });
    if (!trip) {
      throw new NotFoundException({
        code: "TRIP_NOT_FOUND",
        message: "Trip not found.",
      });
    }
    if (trip.status !== CommuteTripStatus.paused) {
      throw new BadRequestException({
        code: "TRIP_NOT_PAUSED",
        message: "Only a paused trip can be resumed.",
      });
    }
    const updated = await this.prisma.commuteTrip.update({
      where: { id: tripId },
      data: { status: CommuteTripStatus.active, pausedAt: null },
    });
    return this.serializeTrip(updated);
  }

  async finishTrip(accountId: string, tripId: string) {
    await this.requireDriverReady(accountId);
    const trip = await this.prisma.commuteTrip.findFirst({
      where: { id: tripId, accountId },
    });
    if (!trip) {
      throw new NotFoundException({
        code: "TRIP_NOT_FOUND",
        message: "Trip not found.",
      });
    }
    if (
      trip.status !== CommuteTripStatus.active &&
      trip.status !== CommuteTripStatus.paused
    ) {
      throw new BadRequestException({
        code: "TRIP_NOT_OPENABLE",
        message: "This trip is already finished.",
      });
    }
    const updated = await this.prisma.commuteTrip.update({
      where: { id: tripId },
      data: {
        status: CommuteTripStatus.finished,
        finishedAt: new Date(),
        pausedAt: null,
      },
    });
    return this.serializeTrip(updated);
  }

  async respondRequest(
    accountId: string,
    requestId: string,
    action: "accept" | "decline",
  ) {
    const driverProfile = await this.requireDriverReady(accountId);
    const riderSelect = {
      id: true,
      phoneE164: true,
      phoneVerifiedAt: true,
      profile: true,
    } as const;

    const req = await this.prisma.rideRequest.findFirst({
      where: { id: requestId, driverAccountId: accountId },
      include: {
        rider: { select: riderSelect },
        stop: true,
        route: true,
      },
    });
    if (!req) {
      throw new NotFoundException({
        code: "REQUEST_NOT_FOUND",
        message: "Request not found.",
      });
    }
    if (req.status !== RideRequestStatus.pending) {
      throw new BadRequestException({
        code: "REQUEST_NOT_PENDING",
        message: "Only pending requests can be updated.",
      });
    }

    if (action === "accept") {
      const acceptedCount = await this.prisma.rideRequest.count({
        where: {
          dailyRouteId: req.dailyRouteId,
          status: RideRequestStatus.accepted,
        },
      });
      if (acceptedCount >= req.route.seatsAvailable) {
        throw new BadRequestException({
          code: "NO_SEATS",
          message: "No seats left on this route.",
        });
      }
    }

    const updated = await this.prisma.rideRequest.update({
      where: { id: requestId },
      data: {
        status:
          action === "accept"
            ? RideRequestStatus.accepted
            : RideRequestStatus.declined,
      },
      include: {
        rider: { select: riderSelect },
        stop: true,
        route: true,
      },
    });

    const stopLabel =
      updated.stop?.address?.split(",")[0] ??
      updated.route.homeAddress.split(",")[0];
    const hostName = driverProfile.displayName.split(" ")[0] || "Someone";

    await this.prisma.appNotification.create({
      data: {
        accountId: updated.riderAccountId,
        title:
          action === "accept" ? "Seat confirmed" : "Seat request declined",
        body:
          action === "accept"
            ? `${hostName} accepted. Meet near ${stopLabel}. Call or chat from your request.`
            : `${hostName} declined this seat. Try another car nearby.`,
        kind: action === "accept" ? "ride_accepted" : "ride_declined",
        href: "/rides/requests",
      },
    });

    if (action === "accept") {
      await this.chat
        .getOrCreateForRequest(accountId, updated.id)
        .catch(() => null);
    }

    return this.serializeRequest(updated);
  }

  async history(accountId: string) {
    await this.requireDriver(accountId);
    const items = await this.prisma.commuteTrip.findMany({
      where: { accountId },
      include: { route: { include: { stops: true } } },
      orderBy: { createdAt: "desc" },
      take: 40,
    });
    return {
      items: items.map((t) => ({
        ...this.serializeTrip(t),
        route: this.serializeRoute(t.route),
      })),
    };
  }
}
