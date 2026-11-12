import {
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import {
  RouteOwnerRole,
  type DailyRouteStatus,
  type Profile,
} from "@prisma/client";
import type { PrismaService } from "../prisma/prisma.service";

export type ResolvedRouteOwner = {
  role: RouteOwnerRole;
  profile: Profile;
};

/**
 * Derive route owner role from the authenticated member profile.
 * Role is never accepted from request bodies.
 */
export function resolveRouteOwnerRole(profile: Profile): RouteOwnerRole {
  if (profile.hasVehicle === true) return RouteOwnerRole.DRIVER;
  if (profile.hasVehicle === false) return RouteOwnerRole.RIDER;
  throw new ForbiddenException({
    code: "ROLE_NOT_SET",
    message: "Finish onboarding before creating routes.",
  });
}

export async function requireProfileForRoutes(
  prisma: PrismaService,
  accountId: string,
): Promise<ResolvedRouteOwner> {
  const profile = await prisma.profile.findUnique({ where: { accountId } });
  if (!profile) {
    throw new ForbiddenException({
      code: "PROFILE_REQUIRED",
      message: "Complete your profile before managing routes.",
    });
  }
  return { role: resolveRouteOwnerRole(profile), profile };
}

export async function requireDriverProfile(
  prisma: PrismaService,
  accountId: string,
): Promise<Profile> {
  const { role, profile } = await requireProfileForRoutes(prisma, accountId);
  if (role !== RouteOwnerRole.DRIVER) {
    throw new ForbiddenException({
      code: "NOT_A_DRIVER",
      message: "Daily routes are for members sharing a car.",
    });
  }
  return profile;
}

export async function requireRiderProfile(
  prisma: PrismaService,
  accountId: string,
): Promise<Profile> {
  const { role, profile } = await requireProfileForRoutes(prisma, accountId);
  if (role !== RouteOwnerRole.RIDER) {
    throw new ForbiddenException({
      code: "NOT_A_RIDER",
      message: "Saved corridors are for members looking for a seat.",
    });
  }
  return profile;
}

export async function assertCommuteRouteOwnership(
  prisma: PrismaService,
  accountId: string,
  commuteRouteId: string,
  options?: { status?: DailyRouteStatus },
) {
  const route = await prisma.commuteRoute.findFirst({
    where: {
      id: commuteRouteId,
      accountId,
      ...(options?.status ? { status: options.status } : {}),
    },
    include: {
      dailyRoute: { include: { stops: true } },
      riderSavedRoute: true,
    },
  });
  if (!route) {
    throw new NotFoundException({
      code: "ROUTE_NOT_FOUND",
      message: "Route not found.",
    });
  }
  return route;
}
