import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  AccountRole,
  DailyRouteStatus,
  Prisma,
  ReviewStatus,
  RideRequestStatus,
  RouteOwnerRole,
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { NotificationService } from "../notifications/notification.service";
import { NotificationEventType } from "../notifications/notification.types";
import { CommuteRoutesService } from "../commute-routes/commute-routes.service";
import { CommunityAreasService } from "../community/community-areas.service";
import {
  CorridorPromotionService,
  isCorridorPromotionExecuteEnabled,
} from "../daily-routes/corridor-promotion.service";
import {
  getPublicLaunchStateForApi,
  isLaunchPreviewEnabled,
} from "../common/launch-context";
import { isWeeklyScheduleComplete } from "../common/weekly-schedule";
import { serializeAdminRegistrationUser } from "./admin-registration";
import type { AdminListUsersQueryDto } from "./admin.dto";

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
    private readonly commuteRoutes: CommuteRoutesService,
    private readonly corridorPromotion: CorridorPromotionService,
    private readonly communityAreas: CommunityAreasService,
    private readonly config: ConfigService,
  ) {}

  async stats() {
    const [
      users,
      drivers,
      riders,
      pendingDrivers,
      activeRoutes,
      driverRoutes,
      riderRoutes,
      openRequests,
      communityAreas,
      onboardingComplete,
    ] = await Promise.all([
      this.prisma.account.count({ where: { role: AccountRole.user } }),
      this.prisma.profile.count({ where: { hasVehicle: true } }),
      this.prisma.profile.count({ where: { hasVehicle: false } }),
      this.prisma.profile.count({
        where: { hasVehicle: true, reviewStatus: ReviewStatus.pending },
      }),
      this.prisma.dailyRoute.count({
        where: { status: DailyRouteStatus.active },
      }),
      this.prisma.commuteRoute.count({
        where: {
          ownerRole: RouteOwnerRole.DRIVER,
          status: DailyRouteStatus.active,
        },
      }),
      this.prisma.commuteRoute.count({
        where: {
          ownerRole: RouteOwnerRole.RIDER,
          status: DailyRouteStatus.active,
        },
      }),
      this.prisma.rideRequest.count({
        where: { status: RideRequestStatus.pending },
      }),
      this.prisma.communityArea.count(),
      this.prisma.profile.count({
        where: {
          account: { role: AccountRole.user },
          setupCompletedAt: { not: null },
        },
      }),
    ]);
    return {
      users,
      drivers,
      riders,
      pendingDrivers,
      activeRoutes,
      driverRoutes,
      riderRoutes,
      openRequests,
      communityAreas,
      onboardingComplete,
      /** Captains awaiting trust review */
      pendingCaptains: pendingDrivers,
      captains: drivers,
      circlers: riders,
    };
  }

  async listUsers(query: AdminListUsersQueryDto = {}) {
    const role = query.role ?? "all";
    const review = query.review ?? "all";
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 25, 100);
    const search = query.search?.trim() ?? "";

    const where: Prisma.ProfileWhereInput = {
      account: { role: AccountRole.user },
      ...(role === "driver" ? { hasVehicle: true } : {}),
      ...(role === "rider" ? { hasVehicle: false } : {}),
      ...(review !== "all" ? { reviewStatus: review } : {}),
      ...(search
        ? {
            OR: [
              {
                displayName: { contains: search, mode: "insensitive" },
              },
              {
                account: {
                  email: { contains: search, mode: "insensitive" },
                },
              },
              {
                account: {
                  phoneE164: { contains: search, mode: "insensitive" },
                },
              },
              {
                homeArea: { contains: search, mode: "insensitive" },
              },
              {
                workArea: { contains: search, mode: "insensitive" },
              },
            ],
          }
        : {}),
    };

    const [total, profiles] = await Promise.all([
      this.prisma.profile.count({ where }),
      this.prisma.profile.findMany({
        where,
        include: {
          account: {
            select: {
              id: true,
              email: true,
              phoneE164: true,
              emailVerifiedAt: true,
              phoneVerifiedAt: true,
              onboardingState: true,
              createdAt: true,
            },
          },
        },
        orderBy: { account: { createdAt: "desc" } },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    const accountIds = profiles.map((p) => p.accountId);

    const [consents, routeCounts, primaryRoutes] = await Promise.all([
      accountIds.length
        ? this.prisma.consentAcknowledgement.findMany({
            where: { accountId: { in: accountIds } },
            select: {
              accountId: true,
              consentCode: true,
              consentVersion: true,
            },
          })
        : Promise.resolve([]),
      accountIds.length
        ? this.prisma.commuteRoute.groupBy({
            by: ["accountId"],
            where: {
              accountId: { in: accountIds },
              status: DailyRouteStatus.active,
            },
            _count: { _all: true },
          })
        : Promise.resolve([]),
      accountIds.length
        ? this.prisma.commuteRoute.findMany({
            where: {
              accountId: { in: accountIds },
              status: DailyRouteStatus.active,
            },
            include: {
              dailyRoute: {
                select: {
                  homeAddress: true,
                  destAddress: true,
                  name: true,
                },
              },
              riderSavedRoute: {
                select: {
                  homeAddress: true,
                  destAddress: true,
                  name: true,
                },
              },
            },
            orderBy: { updatedAt: "desc" },
          })
        : Promise.resolve([]),
    ]);

    const consentMap = new Map<string, Set<string>>();
    for (const row of consents) {
      const key = `${row.consentCode}:${row.consentVersion}`;
      const existing = consentMap.get(row.accountId) ?? new Set<string>();
      existing.add(key);
      consentMap.set(row.accountId, existing);
    }

    const routeCountMap = new Map(
      routeCounts.map((row) => [row.accountId, row._count._all]),
    );

    const primaryRouteMap = new Map<string, (typeof primaryRoutes)[number]>();
    for (const route of primaryRoutes) {
      if (!primaryRouteMap.has(route.accountId)) {
        primaryRouteMap.set(route.accountId, route);
      }
    }

    return {
      items: profiles.map((p) =>
        serializeAdminRegistrationUser({
          profile: p,
          account: p.account,
          acceptedConsentKeys:
            consentMap.get(p.accountId) ?? new Set<string>(),
          routeCount: routeCountMap.get(p.accountId) ?? 0,
          primaryRoute: primaryRouteMap.get(p.accountId)
            ? {
                id: primaryRouteMap.get(p.accountId)!.id,
                ownerRole: primaryRouteMap.get(p.accountId)!.ownerRole,
                dailyRoute:
                  primaryRouteMap.get(p.accountId)!.dailyRoute ?? null,
                riderSavedRoute:
                  primaryRouteMap.get(p.accountId)!.riderSavedRoute ?? null,
              }
            : null,
        }),
      ),
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  /**
   * Permanently delete a member account and everything owned by it. All
   * Account relations are `onDelete: Cascade` (profile, routes, requests,
   * chats, trips, rewards, referrals…), so a single delete removes the user
   * from the database. Admin accounts cannot be deleted here.
   */
  async deleteUser(accountId: string, actingAdminId: string) {
    if (accountId === actingAdminId) {
      throw new BadRequestException({
        code: "CANNOT_DELETE_SELF",
        message: "You cannot delete your own admin account.",
      });
    }

    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      select: { id: true, email: true, role: true },
    });
    if (!account) {
      throw new NotFoundException({
        code: "USER_NOT_FOUND",
        message: "That account no longer exists.",
      });
    }
    if (account.role === AccountRole.admin) {
      throw new BadRequestException({
        code: "CANNOT_DELETE_ADMIN",
        message: "Admin accounts cannot be deleted from the panel.",
      });
    }

    await this.prisma.account.delete({ where: { id: accountId } });

    return {
      deleted: true,
      accountId,
      email: account.email,
      message: "User removed from the database.",
    };
  }

  async getUser(accountId: string) {
    const account = await this.prisma.account.findFirst({
      where: { id: accountId, role: AccountRole.user },
      include: {
        profile: true,
        dailyRoutes: {
          where: { status: DailyRouteStatus.active },
          include: { stops: true, commuteRoute: true },
          orderBy: { updatedAt: "desc" },
          take: 20,
        },
        commuteRoutes: {
          where: { status: DailyRouteStatus.active },
          include: {
            dailyRoute: { include: { stops: true } },
            riderSavedRoute: true,
          },
          orderBy: { updatedAt: "desc" },
          take: 20,
        },
        rideRequestsAsRider: {
          orderBy: { createdAt: "desc" },
          take: 20,
        },
        rideRequestsAsDriver: {
          orderBy: { createdAt: "desc" },
          take: 20,
        },
      },
    });
    if (!account?.profile) {
      throw new NotFoundException({
        code: "USER_NOT_FOUND",
        message: "User not found.",
      });
    }
    const p = account.profile;
    const driverData = (p.driverData ?? {}) as Record<string, unknown>;
    const consents = await this.prisma.consentAcknowledgement.findMany({
      where: { accountId },
      select: { consentCode: true, consentVersion: true },
    });
    const acceptedConsentKeys = new Set(
      consents.map((c) => `${c.consentCode}:${c.consentVersion}`),
    );
    const primaryCommute = account.commuteRoutes[0] ?? null;
    const registration = serializeAdminRegistrationUser({
      profile: p,
      account: {
        id: account.id,
        email: account.email,
        phoneE164: account.phoneE164,
        emailVerifiedAt: account.emailVerifiedAt,
        phoneVerifiedAt: account.phoneVerifiedAt,
        onboardingState: account.onboardingState,
        createdAt: account.createdAt,
      },
      acceptedConsentKeys,
      routeCount: account.commuteRoutes.length,
      primaryRoute: primaryCommute
        ? {
            id: primaryCommute.id,
            ownerRole: primaryCommute.ownerRole,
            dailyRoute: primaryCommute.dailyRoute
              ? {
                  homeAddress: primaryCommute.dailyRoute.homeAddress,
                  destAddress: primaryCommute.dailyRoute.destAddress,
                  name: primaryCommute.dailyRoute.name,
                }
              : null,
            riderSavedRoute: primaryCommute.riderSavedRoute
              ? {
                  homeAddress: primaryCommute.riderSavedRoute.homeAddress,
                  destAddress: primaryCommute.riderSavedRoute.destAddress,
                  name: primaryCommute.riderSavedRoute.name,
                }
              : null,
          }
        : null,
    });
    return {
      accountId: account.id,
      email: account.email,
      phoneE164: account.phoneE164,
      phoneVerified: Boolean(account.phoneVerifiedAt),
      emailVerified: Boolean(account.emailVerifiedAt),
      displayName: p.displayName,
      avatarUrl: p.avatarUrl,
      hasVehicle: p.hasVehicle,
      nic: p.nic,
      reviewStatus: p.reviewStatus,
      reviewNote: p.reviewNote,
      reviewedAt: p.reviewedAt?.toISOString() ?? null,
      reviewedById: p.reviewedById,
      homeArea: p.homeArea,
      workArea: p.workArea,
      commutePrefs: p.commutePrefs,
      paymentPrefs: p.paymentPrefs,
      persona: p.persona,
      driverData,
      riderData: p.riderData,
      reportedAt: p.reportedAt?.toISOString() ?? null,
      reportNote: p.reportNote,
      registration,
      routes: account.dailyRoutes.map((r) => ({
        id: r.id,
        commuteRouteId: r.commuteRouteId,
        ownerRole: r.commuteRoute.ownerRole,
        name: r.name,
        from: r.homeAddress,
        to: r.destAddress,
        seatsAvailable: r.seatsAvailable,
        scheduleMode: r.scheduleMode,
        scheduleDays: r.scheduleDays,
        routeKind: r.routeKind,
        stopCount: r.stops.length,
        stops: r.stops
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
          })),
      })),
      setupCompletedAt: p.setupCompletedAt?.toISOString() ?? null,
      weeklyScheduleCompleted: isWeeklyScheduleComplete(p.commutePrefs),
      detailsSetupCompletedAt:
        p.detailsSetupCompletedAt?.toISOString() ?? null,
      commuteRoutes: account.commuteRoutes.map((r) => ({
        id: r.id,
        ownerRole: r.ownerRole,
        status: r.status,
        variant: r.dailyRoute ? "daily" : "saved",
        variantId: r.dailyRoute?.id ?? r.riderSavedRoute?.id ?? null,
        from:
          r.dailyRoute?.homeAddress ??
          r.riderSavedRoute?.homeAddress ??
          null,
        to:
          r.dailyRoute?.destAddress ??
          r.riderSavedRoute?.destAddress ??
          null,
        updatedAt: r.updatedAt.toISOString(),
      })),
      rideRequestsAsRider: account.rideRequestsAsRider.length,
      rideRequestsAsDriver: account.rideRequestsAsDriver.length,
    };
  }

  async setReview(
    accountId: string,
    adminId: string,
    status: "approved" | "rejected",
    note?: string,
  ) {
    const profile = await this.prisma.profile.findUnique({
      where: { accountId },
    });
    if (!profile || profile.hasVehicle !== true) {
      throw new BadRequestException({
        code: "NOT_A_DRIVER",
        message: "Only drivers can be reviewed.",
      });
    }
    const updated = await this.prisma.profile.update({
      where: { accountId },
      data: {
        reviewStatus:
          status === "approved"
            ? ReviewStatus.approved
            : ReviewStatus.rejected,
        reviewNote: note?.trim() || null,
        reviewedAt: new Date(),
        reviewedById: adminId,
      },
    });

    await this.notifications.publish({
      accountId,
      type: NotificationEventType.REPORT_STATUS_UPDATED,
      idempotencyKey: `REPORT_STATUS_UPDATED:${accountId}:${updated.reviewedAt?.toISOString() ?? "now"}`,
      referenceType: "account",
      referenceId: accountId,
      vars: {
        title:
          status === "approved" ? "You’re approved" : "Profile needs changes",
        detail:
          status === "approved"
            ? "Your car profile is approved. Riders can find you now."
            : note?.trim() ||
              "Please update your photos or details, then resubmit.",
      },
    });

    return {
      accountId,
      displayName: profile.displayName,
      reviewStatus: updated.reviewStatus,
      reviewNote: updated.reviewNote,
      reviewedAt: updated.reviewedAt?.toISOString() ?? null,
      message:
        status === "approved"
          ? `${profile.displayName} is approved. They’ll see it on their Captain dashboard.`
          : `${profile.displayName} was rejected. They’ll see the note on their dashboard.`,
    };
  }

  async listRoutes(filter?: {
    ownerRole?: RouteOwnerRole | "all";
    accountId?: string;
    take?: number;
  }) {
    return this.commuteRoutes.listForAdmin(filter);
  }

  /**
   * Copy route stop landmarks into the community_areas catalog.
   * Read-only on user routes — nothing is deleted or modified on member data.
   */
  async importRouteStopsToCatalog(commuteRouteId: string) {
    const route = await this.prisma.commuteRoute.findUnique({
      where: { id: commuteRouteId },
      include: {
        dailyRoute: {
          include: {
            stops: { orderBy: { sequence: "asc" } },
          },
        },
        account: {
          select: { email: true, profile: { select: { displayName: true } } },
        },
      },
    });
    if (!route?.dailyRoute) {
      throw new NotFoundException("Captain daily route not found.");
    }

    const daily = route.dailyRoute;
    const points: Array<{ address: string; lat: number; lng: number }> = [
      {
        address: daily.homeAddress,
        lat: daily.homeLat,
        lng: daily.homeLng,
      },
      ...daily.stops.map((s) => ({
        address: s.address,
        lat: s.lat,
        lng: s.lng,
      })),
      {
        address: daily.destAddress,
        lat: daily.destLat,
        lng: daily.destLng,
      },
    ];

    await this.communityAreas.feedFromRoute(points);

    return {
      message:
        "Stops copied to pre-defined catalog. User route data was not changed.",
      commuteRouteId,
      memberEmail: route.account.email,
      importedPoints: points.length,
      stopCount: daily.stops.length,
    };
  }

  async promoteStopToCatalog(body: {
    name: string;
    lat: number;
    lng: number;
    cityName?: string | null;
  }) {
    const name = body.name.trim();
    if (!name) throw new BadRequestException("Name is required.");
    const area = await this.communityAreas.upsertArea({
      name,
      lat: body.lat,
      lng: body.lng,
      cityName: body.cityName ?? null,
    });
    return {
      message: "Stop added to pre-defined catalog. User data unchanged.",
      area: area ? this.serializeArea(area) : null,
    };
  }

  serializeArea(a: {
    id: string;
    slug: string;
    name: string;
    cityId: string | null;
    cityName: string | null;
    lat: number;
    lng: number;
    useCount: number;
    updatedAt: Date;
  }) {
    return {
      id: a.id,
      slug: a.slug,
      name: a.name,
      cityId: a.cityId,
      cityName: a.cityName,
      lat: a.lat,
      lng: a.lng,
      useCount: a.useCount,
      updatedAt: a.updatedAt.toISOString(),
    };
  }

  async listCommunityAreas() {
    const items = await this.prisma.communityArea.findMany({
      orderBy: { useCount: "desc" },
      take: 500,
    });
    return {
      items: items.map((a) => this.serializeArea(a)),
    };
  }

  async createCommunityArea(body: {
    name: string;
    cityName?: string | null;
    lat: number;
    lng: number;
  }) {
    const name = body.name.trim();
    const cityName = body.cityName?.trim() || null;
    const slugBase = `${cityName ? `${cityName}-` : ""}${name}`
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80);
    let slug = slugBase || `area-${Date.now()}`;
    const clash = await this.prisma.communityArea.findUnique({ where: { slug } });
    if (clash) slug = `${slug}-${Date.now().toString(36)}`;
    const row = await this.prisma.communityArea.create({
      data: {
        slug,
        name,
        cityName,
        lat: body.lat,
        lng: body.lng,
        useCount: 1,
      },
    });
    return this.serializeArea(row);
  }

  async updateCommunityArea(
    id: string,
    body: {
      name?: string;
      cityName?: string | null;
      lat?: number;
      lng?: number;
      useCount?: number;
    },
  ) {
    const existing = await this.prisma.communityArea.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException({
        code: "AREA_NOT_FOUND",
        message: "Community area not found.",
      });
    }
    const row = await this.prisma.communityArea.update({
      where: { id },
      data: {
        name: body.name?.trim() || undefined,
        cityName:
          body.cityName === undefined
            ? undefined
            : body.cityName?.trim() || null,
        lat: body.lat,
        lng: body.lng,
        useCount: body.useCount,
      },
    });
    return this.serializeArea(row);
  }

  async deleteCommunityArea(id: string) {
    const existing = await this.prisma.communityArea.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException({
        code: "AREA_NOT_FOUND",
        message: "Community area not found.",
      });
    }
    await this.prisma.communityArea.delete({ where: { id } });
    return { message: "Community area deleted.", id };
  }

  corridorPromotionDryRun(query?: { limit?: number; accountId?: string }) {
    return this.corridorPromotion.dryRun(query);
  }

  async corridorPromotionExecute(body: {
    limit?: number;
    accountId?: string;
    confirm: boolean;
  }) {
    if (!body.confirm) {
      throw new BadRequestException({
        code: "CONFIRMATION_REQUIRED",
        message: "Set confirm: true to execute corridor promotion.",
      });
    }
    if (!isCorridorPromotionExecuteEnabled(this.config)) {
      throw new BadRequestException({
        code: "EXECUTE_DISABLED",
        message:
          "Corridor promotion execute is disabled. Set CORRIDOR_PROMOTION_EXECUTE_ENABLED=true on the server.",
      });
    }
    return this.corridorPromotion.promoteBatch(body);
  }

  corridorPromotionStatus() {
    return {
      executeEnabled: isCorridorPromotionExecuteEnabled(this.config),
      readOnlyDryRunAvailable: true,
    };
  }

  launchPreviewStatus() {
    return {
      previewEnabled: isLaunchPreviewEnabled(),
      launchDate: getPublicLaunchStateForApi().launchDate,
      timezone: "Asia/Karachi",
      note:
        "When preview is enabled, admin accounts (and optional allowlists) see post-launch before 14 Sep 2026 00:00 PKT. Normal users are unaffected.",
    };
  }
}
