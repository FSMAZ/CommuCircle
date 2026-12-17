import { workIdentity } from "../common/profile";
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  DailyRouteStatus,
  PaymentMethod,
  ReviewStatus,
  RideRequestStatus,
  RouteStopKind,
  type Account,
  type DailyRoute,
  type Profile,
  type RideRequest,
  type RouteStop,
} from "@prisma/client";
import { CommunityAreasService } from "../community/community-areas.service";
import { BlocksService } from "../blocks/blocks.service";
import { PrismaService } from "../prisma/prisma.service";
import { ensureRiderProfile } from "../common/ensure-rider";
import {
  RealtimeEvents,
  RealtimePublisher,
} from "../realtime/realtime.publisher";
import { NotificationService } from "../notifications/notification.service";
import { NotificationEventType } from "../notifications/notification.types";
import { requireDriverProfile } from "../common/route-ownership";
import {
  partnerEmptyHint,
  partnerVisible,
  type PartnerMode,
} from "../tracking/partner-visibility";
import {
  CreateRideRequestDto,
  DiscoverySearchDto,
} from "./discovery.dto";
import { pinOnCorridor, zonesTouch } from "./hex-cell";
import { scoreRouteForRider } from "./matching-engine";
import { decodePolyline } from "../routing/polyline";
import { RouteCellIndexService } from "./route-cell-index.service";
import {
  assertCanCreateRideRequest,
  toPublicRideRequestStatus,
} from "./ride-request-policy";

type DriverDataShape = {
  vehicleType?: string;
  brand?: string;
  model?: string;
  color?: string;
  seatsAvailable?: number;
  registrationNumber?: string | null;
  vehicles?: Array<{
    photos?: string[];
    vehicleType?: string;
    brand?: string;
    model?: string;
    color?: string;
    registrationNumber?: string | null;
    seatsAvailable?: number;
  }>;
};

type Reputation = { ratingAvg: number | null; reviewCount: number };

type ZonePoint = { lat: number; lng: number };

/** Points about every 900 m from start to end, so the middle of the trip has a hex too. */
function corridorSamples(start: ZonePoint, end: ZonePoint): ZonePoint[] {
  const meanLat = ((start.lat + end.lat) / 2) * (Math.PI / 180);
  const north = (end.lat - start.lat) * 110_540;
  const east = (end.lng - start.lng) * 111_320 * (Math.cos(meanLat) || 1);
  const meters = Math.hypot(north, east);
  const steps = Math.max(1, Math.ceil(meters / 900));
  const points: ZonePoint[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    points.push({
      lat: start.lat + (end.lat - start.lat) * t,
      lng: start.lng + (end.lng - start.lng) * t,
    });
  }
  return points;
}

function pointsOnRoute(route: {
  homeLat: number;
  homeLng: number;
  destLat: number;
  destLng: number;
  encodedPolyline: string | null;
  stops: ReadonlyArray<{ lat: number; lng: number }>;
}): ZonePoint[] {
  const points: ZonePoint[] = [
    { lat: route.homeLat, lng: route.homeLng },
    ...route.stops.map((stop) => ({ lat: stop.lat, lng: stop.lng })),
    { lat: route.destLat, lng: route.destLng },
  ];
  if (route.encodedPolyline) {
    try {
      const line = decodePolyline(route.encodedPolyline);
      for (let i = 0; i < line.length; i += 6) {
        const point = line[i];
        if (point) points.push(point);
      }
    } catch {
      /* Anchors and stops already cover the corridor. */
    }
  }
  return points;
}

/** True when the car's route enters a hex on the rider's corridor, or a hex that touches it. */
function sharesRouteHex(
  riderHome: ZonePoint,
  riderDest: ZonePoint,
  routePoints: readonly ZonePoint[],
) {
  return corridorSamples(riderHome, riderDest).some((point) =>
    zonesTouch(point, routePoints),
  );
}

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
    private readonly blocks: BlocksService,
    private readonly realtime: RealtimePublisher,
    private readonly notifications: NotificationService,
    private readonly routeIndex: RouteCellIndexService,
  ) {}

  async requireRider(accountId: string) {
    return ensureRiderProfile(this.prisma, accountId);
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
    const partnerMode: PartnerMode = body.partnerMode ?? "all";

    const blockedIds = await this.blocks.blockedPeerIds(accountId);

    // Only routes that pass near this rider (geo index); scoring below decides the rest.
    const nearIds = await this.routeIndex.candidateRouteIds(body.home, body.destination, accountId);
    const routes = await this.prisma.dailyRoute.findMany({
      where: {
        ...(nearIds ? { id: { in: nearIds } } : {}),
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
      ...(nearIds ? {} : { take: 80 }),
    });

    const areaBoost = await this.communityAreas.popularityBoost(
      body.home,
      body.destination,
    );

    const matches = routes
      .filter((route) => !blockedIds.has(route.accountId))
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
              ...workIdentity(driverProfile?.commutePrefs),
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
      .filter((match) => {
        const route = routes.find((item) => item.id === match.dailyRouteId);
        if (!route) return false;
        if (!sharesRouteHex(body.home, body.destination, pointsOnRoute(route))) {
          return false;
        }
        return partnerVisible(partnerMode, match.driver.vehicleType);
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);

    let emptyHint: string | null = null;
    if (matches.length === 0) {
      emptyHint =
        routes.length === 0 && partnerMode !== "walk"
          ? "No admin-approved drivers with published drives yet. Once someone finishes setup and is approved, their corridor shows here."
          : partnerEmptyHint(partnerMode);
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

  /**
   * People whose saved route enters this start or end radius.
   * A rider sees cars. A captain sees riders going through the same area.
   */
  async areaPeers(accountId: string, body: DiscoverySearchDto) {
    const { profile } = await this.requireRider(accountId);
    const captain = profile.hasVehicle === true;
    const blockedIds = await this.blocks.blockedPeerIds(accountId);
    const nearIds = await this.routeIndex.candidateRouteIds(body.home, body.destination, accountId, {
      requireSeats: !captain,
      nearStartOnly: false,
    });
    const routes = await this.prisma.dailyRoute.findMany({
      where: {
        ...(nearIds ? { id: { in: nearIds } } : {}),
        status: DailyRouteStatus.active,
        accountId: { not: accountId },
        ...(captain ? {} : { seatsAvailable: { gt: 0 } }),
        account: {
          profile: captain
            ? { hasVehicle: false }
            : { hasVehicle: true, reviewStatus: ReviewStatus.approved },
        },
      },
      include: {
        stops: { orderBy: { sequence: "asc" } },
        account: { include: { profile: true } },
      },
      ...(nearIds ? {} : { take: 80 }),
    });

    const corridor = corridorSamples(body.home, body.destination);
    const items: Array<{
      id: string;
      kind: "vehicle" | "rider";
      name: string;
      detail: string;
      lat: number;
      lng: number;
    }> = [];

    for (const route of routes) {
      if (blockedIds.has(route.accountId)) continue;
      const points = pointsOnRoute(route);
      if (!sharesRouteHex(body.home, body.destination, points)) continue;
      const pin = pinOnCorridor(corridor, points);
      if (!pin) continue;
      const person = route.account.profile;
      const driverData = (person?.driverData ?? {}) as DriverDataShape;
      const vehicle = [driverData.vehicleType, driverData.brand, driverData.model]
        .filter(Boolean)
        .join(" ");
      const fullName = person?.displayName?.trim() || (captain ? "Rider" : "Car");
      items.push({
        id: route.id,
        kind: captain ? "rider" : "vehicle",
        name: fullName.split(/\s+/)[0] ?? fullName,
        detail: captain ? "Going through this area" : vehicle || "Car on this route",
        lat: pin.lat,
        lng: pin.lng,
      });
      if (items.length >= 10) break;
    }

    return { kind: captain ? "riders" : "vehicles", items };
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
    for (const id of unique) map.set(id, { ratingAvg: null, reviewCount: 0 });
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
      route: DailyRoute & { stops: RouteStop[] };
      stop: RouteStop | null;
      driver: Account & { profile: Profile | null };
    },
    reputation?: Reputation,
  ) {
    const driverData = (req.driver.profile?.driverData ??
      {}) as DriverDataShape;
    const primaryVehicle = driverData.vehicles?.[0] ?? {};
    const pickup = {
      lat: req.stop?.lat ?? req.route.homeLat,
      lng: req.stop?.lng ?? req.route.homeLng,
    };
    return {
      id: req.id,
      status: toPublicRideRequestStatus(req.status),
      walkMeters: req.walkMeters,
      walkMinutes: req.walkMinutes,
      note: req.note,
      paymentMethod: req.paymentMethod,
      paymentAccount: req.paymentAccount,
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
        vehicleType:
          primaryVehicle.vehicleType ?? driverData.vehicleType ?? null,
        vehicleColor: driverData.color ?? primaryVehicle.color ?? null,
        vehiclePlate:
          driverData.registrationNumber ??
          primaryVehicle.registrationNumber ??
          null,
        vehicleSeats:
          driverData.seatsAvailable ??
          primaryVehicle.seatsAvailable ??
          req.route.seatsAvailable ??
          null,
        persona: req.driver.profile?.persona ?? null,
        homeArea: req.driver.profile?.homeArea ?? null,
        workArea: req.driver.profile?.workArea ?? null,
        ...workIdentity(req.driver.profile?.commutePrefs),
        nicOnFile: Boolean(req.driver.profile?.nic),
        memberSince: req.driver.createdAt?.toISOString() ?? null,
        ratingAvg: reputation?.ratingAvg ?? null,
        reviewCount: reputation?.reviewCount ?? 0,
        photos: Array.isArray(primaryVehicle.photos)
          ? (primaryVehicle.photos ?? [])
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
    await this.blocks.assertNotBlocked(accountId, route.accountId);
    if (!sharesRouteHex(body.home, body.destination, pointsOnRoute(route))) {
      throw new BadRequestException({
        code: "OUTSIDE_ZONE",
        message:
          "This car is outside your area. You can only join a ride that passes the same hex as your route.",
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

    await assertCanCreateRideRequest(this.prisma, {
      riderAccountId: accountId,
      dailyRouteId: route.id,
    });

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
        paymentMethod: (body.paymentMethod as PaymentMethod | undefined) ?? PaymentMethod.cash,
        paymentAccount:
          body.paymentMethod && body.paymentMethod !== "cash"
            ? body.paymentAccount?.trim() || null
            : null,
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

    await this.notifications.publish({
      accountId: route.accountId,
      type: NotificationEventType.BOOKING_REQUESTED,
      idempotencyKey: `BOOKING_REQUESTED:${created.id}`,
      referenceType: "booking",
      referenceId: created.id,
      vars: { actorName: riderName, place: stopLabel },
    });

    const payload = {
      requestId: created.id,
      dailyRouteId: created.dailyRouteId,
      riderAccountId: created.riderAccountId,
      driverAccountId: created.driverAccountId,
    };
    this.realtime.emitToUsers(
      [created.driverAccountId, created.riderAccountId],
      RealtimeEvents.bookingRequested,
      payload,
    );
    this.realtime.emitToRoom(
      `booking:${created.id}`,
      RealtimeEvents.bookingRequested,
      payload,
    );

    const rep = await this.reputationFor([created.driverAccountId]);
    return this.serializeRequest(created, rep.get(created.driverAccountId));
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
    const rep = await this.reputationFor(items.map((r) => r.driverAccountId));
    return {
      items: items.map((r) =>
        this.serializeRequest(r, rep.get(r.driverAccountId)),
      ),
    };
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
    const rep = await this.reputationFor([req.driverAccountId]);
    return this.serializeRequest(req, rep.get(req.driverAccountId));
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
        rider: { include: { profile: true } },
      },
    });
    const payload = {
      requestId: updated.id,
      dailyRouteId: updated.dailyRouteId,
      riderAccountId: updated.riderAccountId,
      driverAccountId: updated.driverAccountId,
    };
    this.realtime.emitToUsers(
      [updated.driverAccountId, updated.riderAccountId],
      RealtimeEvents.bookingCancelled,
      payload,
    );
    const riderName =
      updated.rider.profile?.displayName?.split(" ")[0] || "The rider";
    await this.notifications.publish({
      accountId: updated.driverAccountId,
      type: NotificationEventType.BOOKING_CANCELLED,
      idempotencyKey: `BOOKING_CANCELLED:${updated.id}`,
      referenceType: "booking",
      referenceId: updated.id,
      vars: { actorName: riderName },
    });
    const rep = await this.reputationFor([updated.driverAccountId]);
    return this.serializeRequest(updated, rep.get(updated.driverAccountId));
  }
}
