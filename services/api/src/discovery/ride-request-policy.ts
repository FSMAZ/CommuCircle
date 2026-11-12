import { BadRequestException } from "@nestjs/common";
import { RideRequestStatus, type PrismaClient } from "@prisma/client";

/** Active seat requests — only one per route per rider at a time. */
export const ACTIVE_RIDE_REQUEST_STATUSES: RideRequestStatus[] = [
  RideRequestStatus.pending,
  RideRequestStatus.accepted,
];

export type RideRequestPublicStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "cancelled";

/** Map DB `declined` to product language `rejected`. */
export function toPublicRideRequestStatus(
  status: RideRequestStatus,
): RideRequestPublicStatus {
  if (status === RideRequestStatus.declined) return "rejected";
  return status as RideRequestPublicStatus;
}

export async function findActiveRideRequestForRoute(
  prisma: Pick<PrismaClient, "rideRequest">,
  input: {
    riderAccountId: string;
    dailyRouteId: string;
  },
) {
  return prisma.rideRequest.findFirst({
    where: {
      riderAccountId: input.riderAccountId,
      dailyRouteId: input.dailyRouteId,
      status: { in: ACTIVE_RIDE_REQUEST_STATUSES },
    },
  });
}

export async function assertCanCreateRideRequest(
  prisma: Pick<PrismaClient, "rideRequest">,
  input: {
    riderAccountId: string;
    dailyRouteId: string;
  },
) {
  const existing = await findActiveRideRequestForRoute(prisma, input);
  if (existing) {
    throw new BadRequestException({
      code: "ACTIVE_REQUEST_EXISTS",
      message:
        "You already have an active seat request on this route. Cancel it or wait for a response before requesting again.",
      existingRequestId: existing.id,
      existingStatus: toPublicRideRequestStatus(existing.status),
    });
  }
}

export function assertPendingTransition(
  current: RideRequestStatus,
  next: RideRequestStatus,
) {
  if (current !== RideRequestStatus.pending) {
    throw new BadRequestException({
      code: "REQUEST_NOT_PENDING",
      message: "Only pending requests can be updated.",
    });
  }
  const allowed: RideRequestStatus[] = [
    RideRequestStatus.accepted,
    RideRequestStatus.declined,
    RideRequestStatus.cancelled,
  ];
  if (!allowed.includes(next)) {
    throw new BadRequestException({
      code: "INVALID_TRANSITION",
      message: `Cannot move request from ${current} to ${next}.`,
    });
  }
}
