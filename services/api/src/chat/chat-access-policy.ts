import { ForbiddenException } from "@nestjs/common";
import { RideRequestStatus, type RideRequest } from "@prisma/client";

/** Chat is available while a seat request is open (pending or accepted). */
export const CHAT_ELIGIBLE_STATUSES: RideRequestStatus[] = [
  RideRequestStatus.pending,
  RideRequestStatus.accepted,
];

export function isChatEligibleStatus(status: RideRequestStatus): boolean {
  return CHAT_ELIGIBLE_STATUSES.includes(status);
}

export function assertChatParticipant(
  req: Pick<RideRequest, "riderAccountId" | "driverAccountId" | "status">,
  accountId: string,
): void {
  if (
    req.riderAccountId !== accountId &&
    req.driverAccountId !== accountId
  ) {
    throw new ForbiddenException({
      code: "NOT_PARTICIPANT",
      message: "You are not part of this conversation.",
    });
  }
  if (!isChatEligibleStatus(req.status)) {
    throw new ForbiddenException({
      code: "CHAT_LOCKED",
      message: "Chat is only available while the seat request is open.",
    });
  }
}

export function canJoinChatForRequest(
  req: Pick<RideRequest, "riderAccountId" | "driverAccountId" | "status">,
  accountId: string,
): boolean {
  const participant =
    req.riderAccountId === accountId || req.driverAccountId === accountId;
  return participant && isChatEligibleStatus(req.status);
}
