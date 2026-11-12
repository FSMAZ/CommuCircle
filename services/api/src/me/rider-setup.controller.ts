import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { AuthService } from "../auth/auth.service";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { PreLaunchGuard } from "../common/pre-launch.guard";
import { PrismaService } from "../prisma/prisma.service";
import { ensureRiderProfile } from "../common/ensure-rider";
import { RiderSetupPatchDto } from "./rider-setup.dto";

type RiderDataShape = {
  maxWalkMinutes?: number;
  preferQuiet?: boolean;
  commuteRoute?: { from?: string; to?: string } | null;
  pickupArea?: string;
  dropoffArea?: string;
  travelTime?: { departAfter?: string; departBefore?: string } | null;
  preferences?: {
    preferQuiet?: boolean;
    womenPreferred?: boolean;
    flexiblePickup?: boolean;
    maxWalkMinutes?: number;
  } | null;
};

@Controller("v1/me/rider-setup")
@UseGuards(PreLaunchGuard)
export class RiderSetupController {
  constructor(
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  async get(@CurrentUser() user: AuthUser) {
    const { profile: p } = await ensureRiderProfile(this.prisma, user.accountId);

    const data = (p.riderData ?? {}) as RiderDataShape;
    const prefs = data.preferences ?? {
      preferQuiet: data.preferQuiet ?? false,
      womenPreferred: false,
      flexiblePickup: true,
      maxWalkMinutes: data.maxWalkMinutes ?? 8,
    };

    return {
      step: p.riderSetupStep ?? "route",
      completed: Boolean(p.riderSetupCompletedAt),
      displayName: p.displayName,
      homeArea: p.homeArea,
      workArea: p.workArea,
      commuteRoute: data.commuteRoute ?? {
        from: p.homeArea ?? "",
        to: p.workArea ?? "",
      },
      pickupArea: data.pickupArea ?? p.homeArea ?? "",
      dropoffArea: data.dropoffArea ?? p.workArea ?? "",
      travelTime: data.travelTime ?? {
        departAfter:
          (p.commutePrefs as { leaveAfter?: string } | null)?.leaveAfter ??
          "08:00",
        departBefore:
          (p.commutePrefs as { leaveBefore?: string } | null)?.leaveBefore ??
          "09:30",
      },
      preferences: prefs,
    };
  }

  @Patch()
  async patch(
    @CurrentUser() user: AuthUser,
    @Body() body: RiderSetupPatchDto,
  ) {
    const { profile: p } = await ensureRiderProfile(this.prisma, user.accountId);

    const current = (p.riderData ?? {}) as RiderDataShape;
    const next: RiderDataShape = { ...current };

    if (body.commuteRoute !== undefined) next.commuteRoute = body.commuteRoute;
    if (body.pickupArea !== undefined) next.pickupArea = body.pickupArea.trim();
    if (body.dropoffArea !== undefined) {
      next.dropoffArea = body.dropoffArea.trim();
    }
    if (body.travelTime !== undefined) next.travelTime = body.travelTime;
    if (body.preferences !== undefined) {
      next.preferences = body.preferences;
      next.preferQuiet = body.preferences?.preferQuiet;
      next.maxWalkMinutes = body.preferences?.maxWalkMinutes;
    }

    await this.prisma.profile.update({
      where: { accountId: user.accountId },
      data: {
        riderData: next as Prisma.InputJsonValue,
        riderSetupStep: body.step ?? p.riderSetupStep,
      },
    });

    return this.get(user);
  }

  @Post("complete")
  @HttpCode(200)
  async complete(@CurrentUser() user: AuthUser) {
    const draft = await this.get(user);

    if (!draft.commuteRoute?.from || !draft.commuteRoute?.to) {
      throw new BadRequestException({
        code: "RIDER_SETUP_INCOMPLETE",
        message: "Add your daily commute route.",
      });
    }
    if (!draft.pickupArea || !draft.dropoffArea) {
      throw new BadRequestException({
        code: "RIDER_SETUP_INCOMPLETE",
        message: "Add preferred pickup and drop-off areas.",
      });
    }
    if (!draft.travelTime?.departAfter || !draft.travelTime?.departBefore) {
      throw new BadRequestException({
        code: "RIDER_SETUP_INCOMPLETE",
        message: "Set your typical travel window.",
      });
    }

    await this.prisma.profile.update({
      where: { accountId: user.accountId },
      data: {
        riderSetupCompletedAt: new Date(),
        riderSetupStep: "recommendations",
      },
    });

    return this.auth.buildMe(user.accountId);
  }
}
