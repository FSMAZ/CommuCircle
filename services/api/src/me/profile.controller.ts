import {
  Body,
  ConflictException,
  Controller,
  Get,
  Patch,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import {
  maybeMarkIdentityComplete,
  maybeMarkNicSubmitted,
  serializeUnifiedProfile,
} from "../common/profile";
import {
  applyNicPatch,
  applyOptionalTrimmedString,
  mergeProfileJsonFields,
  shouldApplyHasVehiclePatch,
} from "../common/profile-patch";
import { applyCommuteLocationPatch } from "../common/location-patch";
import { normalizePhoneE164 } from "../common/phone.util";
import { PrismaService } from "../prisma/prisma.service";
import { ProfilePatchDto } from "./profile.dto";

@Controller("v1/me/profile")
export class ProfileController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getProfile(@CurrentUser() user: AuthUser) {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: user.accountId },
      include: { profile: true },
    });
    return serializeUnifiedProfile(account, account.profile!);
  }

  @Patch()
  async patchProfile(
    @CurrentUser() user: AuthUser,
    @Body() body: ProfilePatchDto,
  ) {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: user.accountId },
      include: { profile: true },
    });
    const profile = account.profile!;

    const commutePrefsPatch: Record<string, unknown> = {
      ...(body.commutePrefs ?? {}),
    };
    const employer = applyOptionalTrimmedString(body.employerName);
    const designation = applyOptionalTrimmedString(body.designation);
    if (employer) commutePrefsPatch.employerName = employer;
    if (designation) commutePrefsPatch.designation = designation;

    const hasJsonPatch =
      body.commutePrefs !== undefined ||
      body.driverData !== undefined ||
      body.riderData !== undefined ||
      body.paymentPrefs !== undefined ||
      Boolean(employer) ||
      Boolean(designation);

    const jsonPatch = hasJsonPatch
      ? mergeProfileJsonFields(profile, {
          driverData: body.driverData,
          riderData: body.riderData,
          paymentPrefs: body.paymentPrefs,
          commutePrefs:
            Object.keys(commutePrefsPatch).length > 0
              ? commutePrefsPatch
              : body.commutePrefs,
        })
      : {};

    const data: Prisma.ProfileUpdateInput = { ...jsonPatch };

    const displayName = applyOptionalTrimmedString(body.displayName);
    if (displayName) data.displayName = displayName;

    if (body.avatarUrl !== undefined && body.avatarUrl !== null) {
      const avatar = body.avatarUrl.trim();
      if (avatar) data.avatarUrl = avatar;
    }

    if (body.persona !== undefined && body.persona.trim()) {
      data.persona = body.persona.trim();
    }

    const nic = applyNicPatch(body.nic);
    if (nic) {
      data.nic = nic;
      const nicSubmitted = maybeMarkNicSubmitted(profile, nic);
      if (nicSubmitted) data.nicSubmittedAt = nicSubmitted;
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

    if (body.hasVehicle !== undefined) {
      if (shouldApplyHasVehiclePatch(profile.hasVehicle, body.hasVehicle)) {
        data.hasVehicle = body.hasVehicle;
      }
    }

    if (Object.keys(data).length > 0) {
      await this.prisma.profile.update({
        where: { accountId: user.accountId },
        data,
      });
    }

    if (body.phoneE164 !== undefined) {
      const raw = body.phoneE164.trim();
      const normalized = raw ? normalizePhoneE164(raw) : null;
      if (normalized && normalized !== account.phoneE164) {
        const taken = await this.prisma.account.findFirst({
          where: { phoneE164: normalized, NOT: { id: user.accountId } },
          select: { id: true },
        });
        if (taken) {
          throw new ConflictException({
            code: "PHONE_IN_USE",
            message:
              "That phone number is already linked to another CommuCircle account.",
          });
        }
      }
      const phoneChanged = normalized !== account.phoneE164;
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
    const refreshedProfile = refreshed.profile!;

    const identityCompleteAt = maybeMarkIdentityComplete(
      refreshedProfile,
      refreshed,
    );
    if (identityCompleteAt) {
      await this.prisma.profile.update({
        where: { accountId: user.accountId },
        data: { identityCompletedAt: identityCompleteAt },
      });
      refreshedProfile.identityCompletedAt = identityCompleteAt;
    }

    return serializeUnifiedProfile(refreshed, refreshedProfile);
  }
}
