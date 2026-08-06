import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  AccountRole,
  DailyRouteStatus,
  ReviewStatus,
  RideRequestStatus,
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async stats() {
    const [
      users,
      drivers,
      riders,
      pendingDrivers,
      activeRoutes,
      openRequests,
      communityAreas,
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
      this.prisma.rideRequest.count({
        where: { status: RideRequestStatus.pending },
      }),
      this.prisma.communityArea.count(),
    ]);
    return {
      users,
      drivers,
      riders,
      pendingDrivers,
      activeRoutes,
      openRequests,
      communityAreas,
    };
  }

  async listUsers(filter?: {
    role?: "driver" | "rider" | "all";
    review?: ReviewStatus | "all";
  }) {
    const profiles = await this.prisma.profile.findMany({
      where: {
        account: { role: AccountRole.user },
        ...(filter?.role === "driver" ? { hasVehicle: true } : {}),
        ...(filter?.role === "rider" ? { hasVehicle: false } : {}),
        ...(filter?.review && filter.review !== "all"
          ? { reviewStatus: filter.review }
          : {}),
      },
      include: {
        account: {
          select: {
            id: true,
            email: true,
            phoneE164: true,
            phoneVerifiedAt: true,
            emailVerifiedAt: true,
            createdAt: true,
            role: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 200,
    });

    return {
      items: profiles.map((p) => ({
        accountId: p.accountId,
        email: p.account.email,
        displayName: p.displayName,
        avatarUrl: p.avatarUrl,
        hasVehicle: p.hasVehicle,
        reviewStatus: p.reviewStatus,
        reviewNote: p.reviewNote,
        phoneE164: p.account.phoneE164,
        phoneVerified: Boolean(p.account.phoneVerifiedAt),
        emailVerified: Boolean(p.account.emailVerifiedAt),
        nic: p.nic,
        homeArea: p.homeArea,
        workArea: p.workArea,
        detailsSetupCompleted: Boolean(p.detailsSetupCompletedAt),
        reportedAt: p.reportedAt?.toISOString() ?? null,
        createdAt: p.account.createdAt.toISOString(),
      })),
    };
  }

  async getUser(accountId: string) {
    const account = await this.prisma.account.findFirst({
      where: { id: accountId, role: AccountRole.user },
      include: {
        profile: true,
        dailyRoutes: {
          where: { status: DailyRouteStatus.active },
          include: { stops: true },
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
      driverData,
      riderData: p.riderData,
      reportedAt: p.reportedAt?.toISOString() ?? null,
      reportNote: p.reportNote,
      routes: account.dailyRoutes.map((r) => ({
        id: r.id,
        name: r.name,
        from: r.homeAddress,
        to: r.destAddress,
        seatsAvailable: r.seatsAvailable,
        scheduleDays: r.scheduleDays,
        stops: r.stops.length,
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

    await this.prisma.appNotification.create({
      data: {
        accountId,
        title:
          status === "approved"
            ? "You’re approved"
            : "Profile needs changes",
        body:
          status === "approved"
            ? "Admin approved your car profile. Riders can find you now — keep your daily drive published."
            : note?.trim() ||
              "Admin asked you to update your photos or details, then resubmit from setup.",
        kind: "review",
        href: "/dashboard",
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
          ? `${profile.displayName} is approved. They’ll see it on their driver dashboard.`
          : `${profile.displayName} was rejected. They’ll see the note on their dashboard.`,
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
}
