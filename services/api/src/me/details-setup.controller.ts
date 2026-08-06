import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
} from "@nestjs/common";
import { Prisma, ReviewStatus } from "@prisma/client";
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { AuthService } from "../auth/auth.service";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { ensureDefaultDailyRoute } from "../daily-routes/ensure-default-route";
import { PrismaService } from "../prisma/prisma.service";

class VehicleDto {
  @IsString()
  id!: string;

  @IsOptional()
  @IsString()
  vehicleType?: string;

  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsString()
  color?: string;

  @IsOptional()
  @IsString()
  registrationNumber?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(6)
  seatsAvailable?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  year?: number | null;

  @IsOptional()
  @IsString()
  presetId?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photos?: string[];
}

class DetailsSetupPatchDto {
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(20)
  nic?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  avatarUrl?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VehicleDto)
  vehicles?: VehicleDto[];
}

@Controller("v1/me/details-setup")
export class DetailsSetupController {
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
    const driverData = (p.driverData ?? {}) as Record<string, unknown>;
    return {
      completed: Boolean(p.detailsSetupCompletedAt),
      hasVehicle: p.hasVehicle,
      nic: p.nic,
      avatarUrl: p.avatarUrl,
      reviewStatus: p.reviewStatus,
      phoneE164: account.phoneE164,
      phoneVerified: Boolean(account.phoneVerifiedAt),
      email: account.email,
      emailVerified: Boolean(account.emailVerifiedAt),
      displayName: p.displayName,
      vehicles: Array.isArray(driverData.vehicles)
        ? driverData.vehicles
        : driverData.brand || driverData.model
          ? [
              {
                id: "primary",
                vehicleType: driverData.vehicleType,
                brand: driverData.brand,
                model: driverData.model,
                color: driverData.color,
                registrationNumber: driverData.registrationNumber,
                seatsAvailable:
                  driverData.seatsAvailable ?? driverData.seats ?? 3,
                photos: [],
              },
            ]
          : [],
    };
  }

  @Patch()
  async patch(
    @CurrentUser() user: AuthUser,
    @Body() body: DetailsSetupPatchDto,
  ) {
    const profile = await this.prisma.profile.findUniqueOrThrow({
      where: { accountId: user.accountId },
    });
    const prev = (profile.driverData ?? {}) as Record<string, unknown>;
    const nextDriver: Record<string, unknown> = { ...prev };

    if (body.vehicles) {
      nextDriver.vehicles = body.vehicles;
      const primary = body.vehicles[0];
      if (primary) {
        nextDriver.vehicleType = primary.vehicleType;
        nextDriver.brand = primary.brand;
        nextDriver.model = primary.model;
        nextDriver.color = primary.color;
        nextDriver.registrationNumber = primary.registrationNumber ?? null;
        nextDriver.seatsAvailable = primary.seatsAvailable ?? 3;
      }
    }

    await this.prisma.profile.update({
      where: { accountId: user.accountId },
      data: {
        ...(body.nic !== undefined ? { nic: body.nic.trim() } : {}),
        ...(body.avatarUrl !== undefined
          ? { avatarUrl: body.avatarUrl.trim() || null }
          : {}),
        driverData: nextDriver as Prisma.InputJsonValue,
      },
    });

    return this.get(user);
  }

  @Post("complete")
  @HttpCode(200)
  async complete(@CurrentUser() user: AuthUser) {
    const draft = await this.get(user);
    if (draft.hasVehicle === true) {
      if (!draft.vehicles?.length) {
        throw new BadRequestException({
          code: "DETAILS_INCOMPLETE",
          message: "Add at least one vehicle.",
        });
      }
      if (!draft.nic || draft.nic.length < 5) {
        throw new BadRequestException({
          code: "DETAILS_INCOMPLETE",
          message: "Add your NIC / CNIC number.",
        });
      }
      if (!draft.avatarUrl) {
        throw new BadRequestException({
          code: "DETAILS_INCOMPLETE",
          message: "Add a clear photo of yourself.",
        });
      }
      const missingPlate = (draft.vehicles as VehicleDto[]).some(
        (v) => !v.registrationNumber?.trim(),
      );
      if (missingPlate) {
        throw new BadRequestException({
          code: "DETAILS_INCOMPLETE",
          message: "Add a registration number for each vehicle.",
        });
      }
      const missingPhotos = (draft.vehicles as VehicleDto[]).some(
        (v) => !v.photos?.length || v.photos.length < 2,
      );
      if (missingPhotos) {
        throw new BadRequestException({
          code: "DETAILS_INCOMPLETE",
          message: "Add at least 2 photos for each vehicle.",
        });
      }
    }

    const profile = await this.prisma.profile.update({
      where: { accountId: user.accountId },
      data: {
        detailsSetupCompletedAt: new Date(),
        ...(draft.hasVehicle === true
          ? {
              driverSetupCompletedAt: new Date(),
              driverSetupStep: "details",
              reviewStatus: ReviewStatus.pending,
              reviewNote: null,
              reviewedAt: null,
              reviewedById: null,
            }
          : {
              riderSetupCompletedAt: new Date(),
              reviewStatus: ReviewStatus.not_required,
            }),
      },
    });

    if (draft.hasVehicle === true) {
      await ensureDefaultDailyRoute(this.prisma, user.accountId, profile);
    }

    return this.auth.buildMe(user.accountId);
  }
}
