import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { AuthService } from "../auth/auth.service";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { ensureDefaultDailyRoute } from "../daily-routes/ensure-default-route";
import { PrismaService } from "../prisma/prisma.service";
import { DriverSetupPatchDto } from "./driver-setup.dto";

type DriverDataShape = {
  vehicleType?: string;
  brand?: string;
  model?: string;
  color?: string;
  registrationNumber?: string | null;
  seatsAvailable?: number;
  defaultRoute?: { from?: string; to?: string } | null;
  schedule?: {
    days?: string[];
    departAfter?: string;
    departBefore?: string;
  } | null;
};

@Controller("v1/me/driver-setup")
export class DriverSetupController {
  constructor(
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  async get(@CurrentUser() user: AuthUser) {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: user.accountId },
      include: { profile: true },
    });
    const p = account.profile!;
    if (p.hasVehicle !== true) {
      throw new BadRequestException({
        code: "NOT_A_DRIVER",
        message: "Car setup is only for members sharing a vehicle.",
      });
    }

    const data = (p.driverData ?? {}) as DriverDataShape;
    return {
      step: p.driverSetupStep ?? "vehicle_type",
      completed: Boolean(p.driverSetupCompletedAt),
      homeArea: p.homeArea,
      workArea: p.workArea,
      commutePrefs: p.commutePrefs,
      vehicleType: data.vehicleType ?? null,
      brand: data.brand ?? null,
      model: data.model ?? null,
      color: data.color ?? null,
      registrationNumber: data.registrationNumber ?? null,
      seatsAvailable: data.seatsAvailable ?? null,
      defaultRoute: data.defaultRoute ?? {
        from: p.homeArea ?? "",
        to: p.workArea ?? "",
      },
      schedule: data.schedule ?? {
        days: (p.commutePrefs as { days?: string[] } | null)?.days ?? [
          "Mon",
          "Tue",
          "Wed",
          "Thu",
          "Fri",
        ],
        departAfter:
          (p.commutePrefs as { leaveAfter?: string } | null)?.leaveAfter ??
          "08:00",
        departBefore:
          (p.commutePrefs as { leaveBefore?: string } | null)?.leaveBefore ??
          "09:30",
      },
    };
  }

  @Patch()
  async patch(
    @CurrentUser() user: AuthUser,
    @Body() body: DriverSetupPatchDto,
  ) {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: user.accountId },
      include: { profile: true },
    });
    const p = account.profile!;
    if (p.hasVehicle !== true) {
      throw new BadRequestException({
        code: "NOT_A_DRIVER",
        message: "Car setup is only for members sharing a vehicle.",
      });
    }

    const current = (p.driverData ?? {}) as DriverDataShape;
    const next: DriverDataShape = { ...current };

    if (body.vehicleType !== undefined) next.vehicleType = body.vehicleType.trim();
    if (body.brand !== undefined) next.brand = body.brand.trim();
    if (body.model !== undefined) next.model = body.model.trim();
    if (body.color !== undefined) next.color = body.color.trim();
    if (body.registrationNumber !== undefined) {
      next.registrationNumber = body.registrationNumber?.trim() || null;
    }
    if (body.seatsAvailable !== undefined) {
      next.seatsAvailable = body.seatsAvailable;
    }
    if (body.defaultRoute !== undefined) next.defaultRoute = body.defaultRoute;
    if (body.schedule !== undefined) next.schedule = body.schedule;

    await this.prisma.profile.update({
      where: { accountId: user.accountId },
      data: {
        driverData: next as Prisma.InputJsonValue,
        driverSetupStep: body.step ?? p.driverSetupStep,
      },
    });

    return this.get(user);
  }

  @Post("complete")
  @HttpCode(200)
  async complete(@CurrentUser() user: AuthUser) {
    const draft = await this.get(user);

    if (!draft.vehicleType || !draft.brand || !draft.model || !draft.color) {
      throw new BadRequestException({
        code: "DRIVER_SETUP_INCOMPLETE",
        message: "Add your vehicle details to continue.",
      });
    }
    if (!draft.seatsAvailable || draft.seatsAvailable < 1) {
      throw new BadRequestException({
        code: "DRIVER_SETUP_INCOMPLETE",
        message: "How many seats can you share?",
      });
    }
    if (!draft.defaultRoute?.from || !draft.defaultRoute?.to) {
      throw new BadRequestException({
        code: "DRIVER_SETUP_INCOMPLETE",
        message: "Set your default daily route.",
      });
    }
    if (!draft.schedule?.days?.length) {
      throw new BadRequestException({
        code: "DRIVER_SETUP_INCOMPLETE",
        message: "Pick at least one day for your schedule.",
      });
    }

    const profile = await this.prisma.profile.update({
      where: { accountId: user.accountId },
      data: {
        driverSetupCompletedAt: new Date(),
        driverSetupStep: "summary",
      },
    });

    await ensureDefaultDailyRoute(this.prisma, user.accountId, profile);

    return this.auth.buildMe(user.accountId);
  }
}
