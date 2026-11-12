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
import {
  captainSubmissionFingerprint,
  mergeCaptainVehicleArrays,
  mirrorPrimaryVehicleToDriverData,
  normalizeCaptainVehicles,
  readCaptainProfileExtras,
  readStoredCaptainFingerprint,
  resolveCaptainReviewUpdate,
  validateCaptainSetup,
  type CaptainProfileExtras,
  type CaptainSetupDraft,
  type CaptainVehicle,
} from "../common/captain-setup";
import {
  applyNicPatch,
} from "../common/profile-patch";
import { maybeMarkNicSubmitted } from "../common/profile";
import { PrismaService } from "../prisma/prisma.service";
import { CaptainSetupPatchDto } from "./captain-setup.dto";

function serializeCaptainSetup(
  profile: {
    accountId: string;
    displayName: string;
    avatarUrl: string | null;
    nic: string | null;
    hasVehicle: boolean | null;
    driverData: unknown;
    driverSetupStep: string | null;
    detailsSetupCompletedAt: Date | null;
    reviewStatus: string;
  },
  account: { phoneE164: string | null },
) {
  const vehicles = normalizeCaptainVehicles(profile.driverData);
  const captainProfile = readCaptainProfileExtras(profile.driverData);
  const draft: CaptainSetupDraft = {
    nic: profile.nic,
    avatarUrl: profile.avatarUrl,
    vehicles,
    captainProfile,
  };
  const validationError = validateCaptainSetup(draft);
  const isCaptain = profile.hasVehicle === true;

  return {
    accountId: profile.accountId,
    displayName: profile.displayName,
    isCaptain,
    inProgress: !isCaptain && Boolean(profile.driverSetupStep?.startsWith("captain_")),
    step: profile.driverSetupStep ?? "captain_welcome",
    completed: Boolean(profile.detailsSetupCompletedAt) && isCaptain,
    readyToSubmit: validationError === null,
    validationError,
    nic: profile.nic,
    avatarUrl: profile.avatarUrl,
    phoneE164: account.phoneE164,
    vehicles,
    captainProfile,
    reviewStatus: profile.reviewStatus,
    hasVehicle: profile.hasVehicle,
  };
}

@Controller("v1/me/captain-setup")
export class CaptainSetupController {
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
    return serializeCaptainSetup(account.profile!, account);
  }

  @Patch()
  async patch(
    @CurrentUser() user: AuthUser,
    @Body() body: CaptainSetupPatchDto,
  ) {
    const profile = await this.prisma.profile.findUniqueOrThrow({
      where: { accountId: user.accountId },
    });
    const prevDriver = (profile.driverData ?? {}) as Record<string, unknown>;
    const data: Prisma.ProfileUpdateInput = {};

    if (body.step !== undefined && body.step.trim()) {
      data.driverSetupStep = body.step.trim();
    }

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

    let nextDriver = { ...prevDriver } as Record<string, unknown>;

    if (body.vehicles?.length) {
      const existing = normalizeCaptainVehicles(profile.driverData);
      const merged = mergeCaptainVehicleArrays(
        existing,
        body.vehicles as CaptainVehicle[],
      );
      nextDriver = mirrorPrimaryVehicleToDriverData(merged, nextDriver);
      if (!profile.driverSetupStep?.startsWith("captain_")) {
        data.driverSetupStep = "captain_vehicle";
      }
    }

    const profilePatch: CaptainProfileExtras = {};
    if (body.drivingLicenseNumber !== undefined) {
      profilePatch.drivingLicenseNumber = body.drivingLicenseNumber.trim();
    }
    if (body.drivingLicensePhotoUrl !== undefined) {
      profilePatch.drivingLicensePhotoUrl = body.drivingLicensePhotoUrl;
    }
    if (body.experienceYears !== undefined) {
      profilePatch.experienceYears = body.experienceYears;
    }
    if (body.linkedInUrl !== undefined) {
      profilePatch.linkedInUrl = body.linkedInUrl;
    }
    if (body.instagramUrl !== undefined) {
      profilePatch.instagramUrl = body.instagramUrl;
    }
    if (body.twitterUrl !== undefined) {
      profilePatch.twitterUrl = body.twitterUrl;
    }
    if (body.bankAccountName !== undefined) {
      profilePatch.bankAccountName = body.bankAccountName;
    }
    if (body.bankName !== undefined) {
      profilePatch.bankName = body.bankName;
    }
    if (body.iban !== undefined) {
      profilePatch.iban = body.iban;
    }

    if (Object.keys(profilePatch).length > 0) {
      nextDriver.captainProfile = {
        ...readCaptainProfileExtras(profile.driverData),
        ...profilePatch,
      };
    }

    if (
      body.vehicles?.length ||
      Object.keys(profilePatch).length > 0
    ) {
      data.driverData = nextDriver as Prisma.InputJsonValue;
    }

    if (
      body.easypaisa !== undefined ||
      body.jazzcash !== undefined ||
      body.bankAccountName !== undefined ||
      body.bankName !== undefined ||
      body.iban !== undefined
    ) {
      const prevPrefs = (profile.paymentPrefs ?? {}) as Record<string, unknown>;
      const cp = readCaptainProfileExtras(profile.driverData);
      data.paymentPrefs = {
        ...prevPrefs,
        ...(body.easypaisa !== undefined ? { easypaisa: body.easypaisa } : {}),
        ...(body.jazzcash !== undefined ? { jazzcash: body.jazzcash } : {}),
        ...(body.bankAccountName !== undefined
          ? { bankAccountName: body.bankAccountName }
          : cp.bankAccountName
            ? { bankAccountName: cp.bankAccountName }
            : {}),
        ...(body.bankName !== undefined
          ? { bankName: body.bankName }
          : cp.bankName
            ? { bankName: cp.bankName }
            : {}),
        ...(body.iban !== undefined
          ? { iban: body.iban }
          : cp.iban
            ? { iban: cp.iban }
            : {}),
      } as Prisma.InputJsonValue;
    }

    if (Object.keys(data).length > 0) {
      await this.prisma.profile.update({
        where: { accountId: user.accountId },
        data,
      });
    }

    return this.get(user);
  }

  @Post("start")
  @HttpCode(200)
  async start(@CurrentUser() user: AuthUser) {
    const profile = await this.prisma.profile.findUniqueOrThrow({
      where: { accountId: user.accountId },
    });

    if (profile.hasVehicle === true) {
      return this.get(user);
    }

    await this.prisma.profile.update({
      where: { accountId: user.accountId },
      data: {
        driverSetupStep: profile.driverSetupStep?.startsWith("captain_")
          ? profile.driverSetupStep
          : "captain_welcome",
      },
    });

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
    const vehicles = normalizeCaptainVehicles(profile.driverData);

    const draft: CaptainSetupDraft = {
      nic: profile.nic,
      avatarUrl: profile.avatarUrl,
      vehicles,
    };

    const validationError = validateCaptainSetup(draft);
    if (validationError) {
      throw new BadRequestException({
        code: "CAPTAIN_SETUP_INCOMPLETE",
        message: validationError,
      });
    }

    const nextFingerprint = captainSubmissionFingerprint(draft);
    const previousFingerprint = readStoredCaptainFingerprint(profile.driverData);
    const reviewUpdate = resolveCaptainReviewUpdate({
      currentReviewStatus: profile.reviewStatus,
      hasVehicle: profile.hasVehicle,
      previousFingerprint,
      nextFingerprint,
    });

    const now = new Date();
    const prevDriver = (profile.driverData ?? {}) as Record<string, unknown>;

    const updated = await this.prisma.profile.update({
      where: { accountId: user.accountId },
      data: {
        hasVehicle: true,
        detailsSetupCompletedAt: profile.detailsSetupCompletedAt ?? now,
        driverSetupCompletedAt: now,
        driverSetupStep: "captain_complete",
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

/** Exported for tests — build PATCH merge result without DB. */
export function buildCaptainPatchPreview(
  profile: {
    driverData: unknown;
    driverSetupStep: string | null;
  },
  body: CaptainSetupPatchDto,
) {
  const prevDriver = (profile.driverData ?? {}) as Record<string, unknown>;
  const patch: Record<string, unknown> = {};

  if (body.step?.trim()) patch.driverSetupStep = body.step.trim();

  if (body.vehicles?.length) {
    const existing = normalizeCaptainVehicles(profile.driverData);
    const merged = mergeCaptainVehicleArrays(
      existing,
      body.vehicles as CaptainVehicle[],
    );
    patch.driverData = mirrorPrimaryVehicleToDriverData(merged, prevDriver);
    if (!profile.driverSetupStep?.startsWith("captain_")) {
      patch.driverSetupStep = "captain_vehicle";
    }
  }

  return patch;
}
