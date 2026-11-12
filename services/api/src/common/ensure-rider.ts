import { ForbiddenException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { PrismaService } from "../prisma/prisma.service";

/**
 * Seat search is for anyone who is not a confirmed driver-only block.
 * Mobile rider onboarding used to skip PATCH hasVehicle, leaving it null.
 * Heal that so existing rider accounts can discover rides.
 */
export async function ensureRiderProfile(
  prisma: PrismaService,
  accountId: string,
) {
  const account = await prisma.account.findUniqueOrThrow({
    where: { id: accountId },
    include: { profile: true },
  });
  let profile = account.profile;
  if (!profile) {
    throw new ForbiddenException({
      code: "NOT_A_RIDER",
      message: "Finish setup before looking for a seat.",
    });
  }

  if (profile.hasVehicle === true) {
    return { account, profile };
  }

  if (profile.hasVehicle !== false || !profile.riderSetupCompletedAt) {
    const riderData =
      profile.riderData ??
      ({
        commuteRoute: {
          from: profile.homeArea ?? "",
          to: profile.workArea ?? "",
        },
        pickupArea: profile.homeArea,
        dropoffArea: profile.workArea,
      } as object);

    profile = await prisma.profile.update({
      where: { accountId },
      data: {
        hasVehicle: false,
        riderSetupCompletedAt: profile.riderSetupCompletedAt ?? new Date(),
        riderData: riderData as Prisma.InputJsonValue,
      },
    });
  }

  return { account, profile };
}
