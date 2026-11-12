import { RideRequestStatus } from "@prisma/client";

import {
  canJoinChatForRequest,
  isChatEligibleStatus,
} from "../chat/chat-access-policy";
import type { BlocksService } from "../blocks/blocks.service";
import type { PrismaService } from "../prisma/prisma.service";

export type ChannelJoinResult =
  | { ok: true }
  | { ok: false; code: string };

export async function authorizeRealtimeChannelJoin(
  prisma: Pick<
    PrismaService,
    "conversation" | "rideRequest" | "commuteTrip"
  >,
  blocks: Pick<BlocksService, "isBlockedEitherWay">,
  input: {
    accountId: string;
    channel: string;
    id: string;
    launched: boolean;
  },
): Promise<ChannelJoinResult> {
  const { accountId, channel, id, launched } = input;

  if (channel === "user") {
    return id === accountId ? { ok: true } : { ok: false, code: "FORBIDDEN_USER" };
  }

  if (!launched) {
    return { ok: false, code: "PRE_LAUNCH" };
  }

  if (channel === "conversation") {
    const conv = await prisma.conversation.findUnique({
      where: { id },
      select: {
        riderAccountId: true,
        driverAccountId: true,
        rideRequestId: true,
      },
    });
    if (!conv) return { ok: false, code: "CONVERSATION_NOT_FOUND" };
    if (!conv.rideRequestId) {
      const participant =
        conv.riderAccountId === accountId || conv.driverAccountId === accountId;
      if (!participant) return { ok: false, code: "FORBIDDEN_CONVERSATION" };
      if (await blocks.isBlockedEitherWay(conv.riderAccountId, conv.driverAccountId)) {
        return { ok: false, code: "BLOCKED" };
      }
      return { ok: true };
    }
    const req = await prisma.rideRequest.findUnique({
      where: { id: conv.rideRequestId },
      select: { riderAccountId: true, driverAccountId: true, status: true },
    });
    if (!req || !canJoinChatForRequest(req, accountId)) {
      return { ok: false, code: "FORBIDDEN_CONVERSATION" };
    }
    if (await blocks.isBlockedEitherWay(conv.riderAccountId, conv.driverAccountId)) {
      return { ok: false, code: "BLOCKED" };
    }
    return { ok: true };
  }

  if (channel === "booking") {
    const req = await prisma.rideRequest.findUnique({
      where: { id },
      select: { riderAccountId: true, driverAccountId: true, status: true },
    });
    if (!req) return { ok: false, code: "REQUEST_NOT_FOUND" };
    const participant =
      req.riderAccountId === accountId || req.driverAccountId === accountId;
    if (!participant || !isChatEligibleStatus(req.status)) {
      return { ok: false, code: "FORBIDDEN_BOOKING" };
    }
    if (await blocks.isBlockedEitherWay(req.riderAccountId, req.driverAccountId)) {
      return { ok: false, code: "BLOCKED" };
    }
    return { ok: true };
  }

  if (channel === "trip") {
    const trip = await prisma.commuteTrip.findUnique({
      where: { id },
      select: { accountId: true, dailyRouteId: true },
    });
    if (!trip) return { ok: false, code: "TRIP_NOT_FOUND" };
    if (trip.accountId === accountId) return { ok: true };
    const seat = await prisma.rideRequest.findFirst({
      where: {
        dailyRouteId: trip.dailyRouteId,
        riderAccountId: accountId,
        status: RideRequestStatus.accepted,
      },
      select: { id: true, driverAccountId: true },
    });
    if (!seat) return { ok: false, code: "FORBIDDEN_TRIP" };
    if (await blocks.isBlockedEitherWay(accountId, trip.accountId)) {
      return { ok: false, code: "BLOCKED" };
    }
    return { ok: true };
  }

  return { ok: false, code: "UNKNOWN_CHANNEL" };
}
