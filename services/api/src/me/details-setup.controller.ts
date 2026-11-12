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
import { Prisma, ReviewStatus } from "@prisma/client";
import { Type } from "class-transformer";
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

import { AuthService } from "../auth/auth.service";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import {
  captainSubmissionFingerprint,
  mergeCaptainVehicleArrays,
  mirrorPrimaryVehicleToDriverData,
  normalizeCaptainVehicles,
  readStoredCaptainFingerprint,
  resolveCaptainReviewUpdate,
  validateCaptainSetup,
  type CaptainSetupDraft,
  type CaptainVehicle,
} from "../common/captain-setup";
import { PreLaunchGuard } from "../common/pre-launch.guard";
import { applyNicPatch } from "../common/profile-patch";
import { maybeMarkNicSubmitted } from "../common/profile";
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
  avatarUrl?: string | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VehicleDto)
  vehicles?: VehicleDto[];
}

@Controller("v1/me/details-setup")
@UseGuards(PreLaunchGuard)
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
    const vehicles = normalizeCaptainVehicles(p.driverData);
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
      vehicles,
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
    const data: Prisma.ProfileUpdateInput = {};

    const nic = applyNicPatch(body.nic);
    if (nic) {
      data.nic = nic;
      const nicSubmitted = maybeMarkNicSubmitted(profile, nic);
      if (nicSubmitted) data.nicSubmittedAt = nicSubmitted;
    }

    if (body.avatarUrl !== undefined && body.avatarUrl !== null) {
      const avatar = body.avatarUrl.trim();
      if (avatar) data.avatarUrl = avatar;
    }

    if (body.vehicles?.length) {
      const existing = normalizeCaptainVehicles(profile.driverData);
      const merged = mergeCaptainVehicleArrays(
        existing,
        body.vehicles as CaptainVehicle[],
      );
      data.driverData = mirrorPrimaryVehicleToDriverData(
        merged,
        prev,
      ) as Prisma.InputJsonValue;
    }

    if (Object.keys(data).length > 0) {
      await this.prisma.profile.update({
        where: { accountId: user.accountId },
        data,
      });
    }

    return this.get(user);
  }

  @Post("complete")
  @HttpCode(200)
  async complete(@CurrentUser() user: AuthUser) {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: user.accountId },
      include: { profile: true },
    });
    const profile = account.profile!;

    if (profile.hasVehicle !== true) {
      const updated = await this.prisma.profile.update({
        where: { accountId: user.accountId },
        data: {
          detailsSetupCompletedAt: new Date(),
          riderSetupCompletedAt: new Date(),
          reviewStatus: ReviewStatus.not_required,
        },
      });
      return this.auth.buildMe(user.accountId);
    }

    const vehicles = normalizeCaptainVehicles(profile.driverData);
    const draft: CaptainSetupDraft = {
      nic: profile.nic,
      avatarUrl: profile.avatarUrl,
      vehicles,
    };

    const validationError = validateCaptainSetup(draft);
    if (validationError) {
      throw new BadRequestException({
        code: "DETAILS_INCOMPLETE",
        message: validationError,
      });
    }

    const now = new Date();
    const nextFingerprint = captainSubmissionFingerprint(draft);
    const previousFingerprint = readStoredCaptainFingerprint(profile.driverData);
    const reviewUpdate = resolveCaptainReviewUpdate({
      currentReviewStatus: profile.reviewStatus,
      hasVehicle: profile.hasVehicle,
      previousFingerprint,
      nextFingerprint,
    });

    const prevDriver = (profile.driverData ?? {}) as Record<string, unknown>;
    const updated = await this.prisma.profile.update({
      where: { accountId: user.accountId },
      data: {
        detailsSetupCompletedAt: profile.detailsSetupCompletedAt ?? now,
        driverSetupCompletedAt: now,
        driverSetupStep: "details",
        driverData: {
          ...mirrorPrimaryVehicleToDriverData(vehicles, prevDriver),
          captainSubmissionFingerprint: nextFingerprint,
        } as Prisma.InputJsonValue,
        ...reviewUpdate,
      },
    });

    void updated;

    return this.auth.buildMe(user.accountId);
  }
}
