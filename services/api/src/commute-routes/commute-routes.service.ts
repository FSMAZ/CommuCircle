import {
  BadRequestException,
  Injectable,
} from "@nestjs/common";
import {
  DailyRouteStatus,
  RouteOwnerRole,
  type Prisma,
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import {
  assertCommuteRouteOwnership,
  requireProfileForRoutes,
  requireRiderProfile,
} from "../common/route-ownership";
import { CreateCommuteRouteDraftDto } from "./commute-routes.dto";
import {
  serializeCommuteRoute,
  type CommuteRouteBundle,
} from "./commute-route.serializer";

const COMMUTE_ROUTE_INCLUDE = {
  dailyRoute: { include: { stops: true } },
  riderSavedRoute: true,
} as const;

@Injectable()
export class CommuteRoutesService {
  constructor(private readonly prisma: PrismaService) {}

  async listMine(accountId: string) {
    const { role } = await requireProfileForRoutes(this.prisma, accountId);
    const items = await this.prisma.commuteRoute.findMany({
      where: {
        accountId,
        ownerRole: role,
        status: DailyRouteStatus.active,
      },
      include: COMMUTE_ROUTE_INCLUDE,
      orderBy: { updatedAt: "desc" },
    });
    return {
      ownerRole: role,
      items: items.map((route) => serializeCommuteRoute(route)),
    };
  }

  async getMine(accountId: string, commuteRouteId: string) {
    const route = await assertCommuteRouteOwnership(
      this.prisma,
      accountId,
      commuteRouteId,
      { status: DailyRouteStatus.active },
    );
    return serializeCommuteRoute(route);
  }

  /**
   * Create a minimal rider corridor (full driver routes use /v1/me/daily-routes).
   * Role is resolved server-side; clients cannot spoof DRIVER/RIDER.
   */
  async createDraft(accountId: string, body: CreateCommuteRouteDraftDto) {
    const { role } = await requireProfileForRoutes(this.prisma, accountId);

    if (role === RouteOwnerRole.DRIVER) {
      throw new BadRequestException({
        code: "USE_DAILY_ROUTES",
        message:
          "Captain routes with stops and seats use POST /v1/me/daily-routes.",
      });
    }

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
      include: COMMUTE_ROUTE_INCLUDE,
    });

    return serializeCommuteRoute(created);
  }

  async archiveMine(accountId: string, commuteRouteId: string) {
    const route = await assertCommuteRouteOwnership(
      this.prisma,
      accountId,
      commuteRouteId,
      { status: DailyRouteStatus.active },
    );

    await this.prisma.commuteRoute.update({
      where: { id: route.id },
      data: { status: DailyRouteStatus.archived },
    });

    if (route.dailyRoute) {
      await this.prisma.dailyRoute.update({
        where: { id: route.dailyRoute.id },
        data: { status: DailyRouteStatus.archived },
      });
    }

    return { message: "Route archived.", id: route.id };
  }

  async listForAdmin(filter?: {
    ownerRole?: RouteOwnerRole | "all";
    accountId?: string;
    take?: number;
  }) {
    const ownerRole =
      filter?.ownerRole && filter.ownerRole !== "all"
        ? filter.ownerRole
        : undefined;

    const items = await this.prisma.commuteRoute.findMany({
      where: {
        status: DailyRouteStatus.active,
        ...(ownerRole ? { ownerRole } : {}),
        ...(filter?.accountId ? { accountId: filter.accountId } : {}),
      },
      include: {
        ...COMMUTE_ROUTE_INCLUDE,
        account: {
          select: {
            id: true,
            email: true,
            profile: {
              select: { displayName: true, hasVehicle: true },
            },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: filter?.take ?? 200,
    });

    return {
      items: items.map((route) => {
        const daily = route.dailyRoute;
        const summary = serializeCommuteRoute(route as CommuteRouteBundle);
        return {
          id: route.id,
          ownerRole: route.ownerRole,
          status: route.status,
          accountId: route.accountId,
          member: {
            email: route.account.email,
            displayName: route.account.profile?.displayName ?? "Member",
            hasVehicle: route.account.profile?.hasVehicle ?? null,
          },
          summary,
          stops:
            daily?.stops
              .slice()
              .sort((a, b) => a.sequence - b.sequence)
              .map((s) => ({
                id: s.id,
                kind: s.kind,
                sequence: s.sequence,
                address: s.address,
                lat: s.lat,
                lng: s.lng,
                optional: s.optional,
              })) ?? [],
          home: daily
            ? {
                address: daily.homeAddress,
                lat: daily.homeLat,
                lng: daily.homeLng,
              }
            : null,
          destination: daily
            ? {
                address: daily.destAddress,
                lat: daily.destLat,
                lng: daily.destLng,
              }
            : null,
          updatedAt: route.updatedAt.toISOString(),
        };
      }),
    };
  }

  /**
   * Create commute identity row for a new driver daily route (internal).
   */
  async createDriverIdentity(
    tx: Pick<PrismaService, "commuteRoute"> | Prisma.TransactionClient,
    accountId: string,
  ) {
    return tx.commuteRoute.create({
      data: {
        accountId,
        ownerRole: RouteOwnerRole.DRIVER,
        status: DailyRouteStatus.active,
      },
    });
  }
}
