import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { AuthService } from "../auth/auth.service";
import { ReferralsService } from "../referrals/referrals.service";
import { OtpConfirmDto } from "../auth/auth.dto";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import {
  maybeMarkIdentityComplete,
  maybeMarkNicSubmitted,
} from "../common/profile";
import {
  applyNicPatch,
  applyOptionalTrimmedString,
  mergeProfileJsonFields,
  shouldApplyHasVehiclePatch,
} from "../common/profile-patch";
import { applyCommuteLocationPatch } from "../common/location-patch";
import { PrismaService } from "../prisma/prisma.service";
import {
  FirebasePhoneTokenDto,
  OnboardingPatchDto,
  PhoneRequestDto,
} from "./onboarding.dto";
import { OnboardingState } from "@prisma/client";
import { normalizePhoneE164 } from "../common/phone.util";
import { sanitizeDisplayName } from "../common/text-sanitize";
import { getLaunchStateForAccount } from "../common/launch-context";

@Controller("v1/me")
export class OnboardingMeController {
  constructor(
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
    private readonly referrals: ReferralsService,
  ) {}

  @Get("onboarding")
  async getOnboarding(@CurrentUser() user: AuthUser) {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: user.accountId },
      include: { profile: true },
    });
    const p = account.profile!;
    return {
      step: p.setupStep ?? "welcome",
      completed: Boolean(p.setupCompletedAt),
      avatarUrl: p.avatarUrl,
      fullName: p.displayName,
      phoneE164: account.phoneE164,
      phoneVerified: Boolean(account.phoneVerifiedAt),
      persona: p.persona,
      hasVehicle: p.hasVehicle,
      driverData: p.driverData,
      riderData: p.riderData,
      commutePrefs: p.commutePrefs,
      paymentPrefs: p.paymentPrefs,
      homeArea: p.homeArea,
      workArea: p.workArea,
      homeLat: p.homeLat,
      homeLng: p.homeLng,
      workLat: p.workLat,
      workLng: p.workLng,
      nic: p.nic,
      notificationsEnabled: p.notificationsEnabled,
    };
  }

  @Patch("onboarding")
  async patchOnboarding(
    @CurrentUser() user: AuthUser,
    @Body() body: OnboardingPatchDto,
  ) {
    const profile = await this.prisma.profile.findUniqueOrThrow({
      where: { accountId: user.accountId },
    });

    const data: Prisma.ProfileUpdateInput = {};
    if (body.step !== undefined) data.setupStep = body.step;
    if (body.avatarUrl !== undefined) data.avatarUrl = body.avatarUrl;
    if (body.fullName !== undefined) data.displayName = sanitizeDisplayName(body.fullName);
    if (body.persona !== undefined) data.persona = body.persona;
    if (body.hasVehicle !== undefined) {
      // Never downgrade an existing Captain to Circler via onboarding PATCH.
      if (shouldApplyHasVehiclePatch(profile.hasVehicle, body.hasVehicle)) {
        data.hasVehicle = body.hasVehicle;
      }
    }

    Object.assign(
      data,
      mergeProfileJsonFields(profile, {
        driverData: body.driverData,
        riderData: body.riderData,
        commutePrefs: body.commutePrefs,
      }),
    );
    if (body.paymentPrefs !== undefined) {
      Object.assign(
        data,
        mergeProfileJsonFields(profile, { paymentPrefs: body.paymentPrefs }),
      );
    }
    const homeArea = applyOptionalTrimmedString(body.homeArea);
    const workArea = applyOptionalTrimmedString(body.workArea);
    Object.assign(
      data,
      applyCommuteLocationPatch({
        homeArea: homeArea ?? undefined,
        workArea: workArea ?? undefined,
        homeLat: body.homeLat,
        homeLng: body.homeLng,
        workLat: body.workLat,
        workLng: body.workLng,
      }),
    );
    if (body.nic !== undefined) {
      const nic = applyNicPatch(body.nic);
      if (nic) {
        data.nic = nic;
        const nicSubmitted = maybeMarkNicSubmitted(profile, nic);
        if (nicSubmitted) data.nicSubmittedAt = nicSubmitted;
      }
    }
    if (body.notificationsEnabled !== undefined) {
      data.notificationsEnabled = body.notificationsEnabled;
    }

    await this.prisma.profile.update({
      where: { accountId: user.accountId },
      data,
    });

    if (body.phoneE164 !== undefined) {
      const raw = body.phoneE164.trim();
      const normalized = raw ? normalizePhoneE164(raw) : null;
      const current = await this.prisma.account.findUniqueOrThrow({
        where: { id: user.accountId },
        select: { phoneE164: true, phoneVerifiedAt: true },
      });

      if (normalized && normalized !== current.phoneE164) {
        const taken = await this.prisma.account.findFirst({
          where: { phoneE164: normalized, NOT: { id: user.accountId } },
          select: { id: true },
        });
        if (taken) {
          throw new ConflictException({
            code: "PHONE_IN_USE",
            message:
              "That phone number is already linked to another CommuCircle account. Use a different number, or sign in to the account that already has this number.",
          });
        }
      }

      const phoneChanged = normalized !== current.phoneE164;
      await this.prisma.account.update({
        where: { id: user.accountId },
        data: {
          phoneE164: normalized,
          ...(phoneChanged ? { phoneVerifiedAt: null } : {}),
        },
      });
    }

    const refreshed = await this.prisma.account.findUniqueOrThrow({
      where: { id: user.accountId },
      include: { profile: true },
    });
    const identityCompleteAt = maybeMarkIdentityComplete(
      refreshed.profile!,
      refreshed,
    );
    if (identityCompleteAt) {
      await this.prisma.profile.update({
        where: { accountId: user.accountId },
        data: { identityCompletedAt: identityCompleteAt },
      });
    }

    return this.getOnboarding(user);
  }

  @Post("onboarding/complete")
  @HttpCode(200)
  async complete(@CurrentUser() user: AuthUser) {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: user.accountId },
      include: { profile: true },
    });
    const profile = account.profile!;

    if (!profile.displayName || profile.displayName.trim().length < 2) {
      throw new BadRequestException({
        code: "SETUP_INCOMPLETE",
        message: "Add your name to finish.",
      });
    }

    let hasVehicle = resolveHasVehicleOnComplete(profile.hasVehicle);
    if (profile.hasVehicle === null || profile.hasVehicle === undefined) {
      await this.prisma.profile.update({
        where: { accountId: user.accountId },
        data: { hasVehicle: false },
      });
    }

    const isRider = hasVehicle === false;
    const now = new Date();
    const preLaunch = getLaunchStateForAccount(account).preLaunch;

    await this.prisma.$transaction([
      this.prisma.profile.update({
        where: { accountId: user.accountId },
        data: {
          setupCompletedAt: now,
          setupStep: "weekly_schedule",
          persona: profile.persona ?? "other",
          identityCompletedAt: profile.identityCompletedAt ?? now,
          ...(preLaunch
            ? {}
            : {
                detailsSetupCompletedAt: now,
                ...(isRider
                  ? { riderSetupCompletedAt: now }
                  : { driverSetupCompletedAt: now }),
              }),
        },
      }),
      this.prisma.account.update({
        where: { id: user.accountId },
        data: { onboardingState: OnboardingState.completed },
      }),
    ]);

    await this.referrals.qualifyOnboardingComplete(user.accountId);
    return this.auth.buildMe(user.accountId);
  }

  @Post("phone/firebase")
  @HttpCode(200)
  linkFirebasePhone(
    @CurrentUser() user: AuthUser,
    @Body() body: FirebasePhoneTokenDto,
  ) {
    return this.auth.linkFirebasePhone(user.accountId, body.idToken);
  }

  @Post("phone/verification")
  @HttpCode(202)
  requestPhone(
    @CurrentUser() user: AuthUser,
    @Body() body: PhoneRequestDto,
  ) {
    return this.auth.issuePhoneChallenge(user.accountId, body.phoneE164);
  }

  @Post("phone/verification/confirm")
  @HttpCode(200)
  confirmPhone(@CurrentUser() user: AuthUser, @Body() body: OtpConfirmDto) {
    return this.auth.confirmPhone(user.accountId, body.otp);
  }
}

/**
 * Resolve hasVehicle for onboarding completion without downgrading Captains.
 * Exported for unit tests.
 */
export function resolveHasVehicleOnComplete(
  currentHasVehicle: boolean | null | undefined,
): boolean {
  if (currentHasVehicle === true) return true;
  if (currentHasVehicle === false) return false;
  return false;
}

export { shouldApplyHasVehiclePatch } from "../common/profile-patch";

/**
 * Build merged JSON field values for onboarding PATCH.
 * Exported for unit tests.
 */
export function mergeOnboardingJsonFields(
  profile: {
    driverData: unknown;
    riderData: unknown;
    commutePrefs: unknown;
  },
  body: Pick<
    OnboardingPatchDto,
    "driverData" | "riderData" | "commutePrefs"
  >,
) {
  return mergeProfileJsonFields(profile, body);
}
