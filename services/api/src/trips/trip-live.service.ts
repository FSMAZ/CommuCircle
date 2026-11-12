import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { CommuteTripStatus, RideRequestStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { RealtimeEvents, RealtimePublisher } from "../realtime/realtime.publisher";

const STALE_MS = 60_000;
const FUTURE_SLACK_MS = 10_000;

@Injectable()
export class TripLiveService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimePublisher,
  ) {}

  async updateLocation(
    accountId: string,
    tripId: string,
    input: {
      lat: number;
      lng: number;
      heading?: number;
      recordedAt?: string;
      accuracyMeters?: number;
    },
  ) {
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
        message: "Location is only accepted during an active trip.",
      });
    }
    if (
      !Number.isFinite(input.lat) ||
      !Number.isFinite(input.lng) ||
      input.lat < -90 ||
      input.lat > 90 ||
      input.lng < -180 ||
      input.lng > 180
    ) {
      throw new BadRequestException({
        code: "INVALID_COORDINATES",
        message: "Coordinates are not valid.",
      });
    }
    if (input.accuracyMeters != null && input.accuracyMeters > 250) {
      throw new BadRequestException({
        code: "LOCATION_TOO_INACCURATE",
        message: "Wait for a more accurate GPS fix.",
      });
    }

    const recordedAt = input.recordedAt
      ? new Date(input.recordedAt)
      : new Date();
    if (Number.isNaN(recordedAt.getTime())) {
      throw new BadRequestException({
        code: "INVALID_TIMESTAMP",
        message: "recordedAt is not a valid time.",
      });
    }
    const now = Date.now();
    if (now - recordedAt.getTime() > STALE_MS) {
      throw new BadRequestException({
        code: "STALE_LOCATION",
        message: "That location fix is too old.",
      });
    }
    if (recordedAt.getTime() - now > FUTURE_SLACK_MS) {
      throw new BadRequestException({
        code: "FUTURE_LOCATION",
        message: "That location fix is in the future.",
      });
    }

    const updated = await this.prisma.commuteTrip.update({
      where: { id: tripId },
      data: {
        liveLat: input.lat,
        liveLng: input.lng,
        liveHeading: input.heading ?? null,
        liveAt: recordedAt,
      },
    });

    const payload = this.serializeLive(updated);
    const audience = await this.audience(updated.accountId, updated.dailyRouteId);
    this.realtime.emitToUsers(audience, RealtimeEvents.locationUpdated, payload);
    this.realtime.emitToRoom(`trip:${tripId}`, RealtimeEvents.locationUpdated, payload);
    return payload;
  }

  async getLocation(accountId: string, tripId: string) {
    const trip = await this.prisma.commuteTrip.findUnique({
      where: { id: tripId },
    });
    if (!trip) {
      throw new NotFoundException({
        code: "TRIP_NOT_FOUND",
        message: "Trip not found.",
      });
    }
    const allowed = await this.canView(accountId, trip.accountId, trip.dailyRouteId);
    if (!allowed) {
      throw new ForbiddenException({
        code: "NOT_TRIP_MEMBER",
        message: "You are not on this trip.",
      });
    }
    return this.serializeLive(trip);
  }

  async audience(driverAccountId: string, dailyRouteId: string) {
    const riders = await this.prisma.rideRequest.findMany({
      where: {
        dailyRouteId,
        driverAccountId,
        status: RideRequestStatus.accepted,
      },
      select: { riderAccountId: true },
    });
    return [driverAccountId, ...riders.map((r) => r.riderAccountId)];
  }

  private async canView(
    accountId: string,
    driverAccountId: string,
    dailyRouteId: string,
  ) {
    if (accountId === driverAccountId) return true;
    const seat = await this.prisma.rideRequest.findFirst({
      where: {
        dailyRouteId,
        riderAccountId: accountId,
        status: RideRequestStatus.accepted,
      },
      select: { id: true },
    });
    return Boolean(seat);
  }

  serializeLive(trip: {
    id: string;
    status: CommuteTripStatus;
    liveLat: number | null;
    liveLng: number | null;
    liveHeading: number | null;
    liveAt: Date | null;
  }) {
    return {
      tripId: trip.id,
      status: trip.status,
      coordinate:
        trip.liveLat != null && trip.liveLng != null
          ? { lat: trip.liveLat, lng: trip.liveLng }
          : null,
      heading: trip.liveHeading,
      recordedAt: trip.liveAt?.toISOString() ?? null,
    };
  }
}
