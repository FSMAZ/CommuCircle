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
import { OtpConfirmDto } from "../auth/auth.dto";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { PrismaService } from "../prisma/prisma.service";
import { OnboardingPatchDto, PhoneRequestDto } from "./onboarding.dto";
import { OnboardingState } from "@prisma/client";
import { normalizePhoneE164 } from "../common/phone.util";

@Controller("v1/me")
export class OnboardingMeController {
  constructor(
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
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
      homeArea: p.homeArea,
      workArea: p.workArea,
      notificationsEnabled: p.notificationsEnabled,
    };
  }

  @Patch("onboarding")
  async patchOnboarding(
    @CurrentUser() user: AuthUser,
    @Body() body: OnboardingPatchDto,
  ) {
    const data: Prisma.ProfileUpdateInput = {};
    if (body.step !== undefined) data.setupStep = body.step;
    if (body.avatarUrl !== undefined) data.avatarUrl = body.avatarUrl;
    if (body.fullName !== undefined) data.displayName = body.fullName.trim();
    if (body.persona !== undefined) data.persona = body.persona;
    if (body.hasVehicle !== undefined) data.hasVehicle = body.hasVehicle;
    if (body.driverData !== undefined) {
      data.driverData =
        body.driverData === null
          ? Prisma.DbNull
          : (body.driverData as Prisma.InputJsonValue);
    }
    if (body.riderData !== undefined) {
      data.riderData =
        body.riderData === null
          ? Prisma.DbNull
          : (body.riderData as Prisma.InputJsonValue);
    }
    if (body.commutePrefs !== undefined) {
      data.commutePrefs =
        body.commutePrefs === null
          ? Prisma.DbNull
          : (body.commutePrefs as Prisma.InputJsonValue);
    }
    if (body.homeArea !== undefined) data.homeArea = body.homeArea.trim();
    if (body.workArea !== undefined) data.workArea = body.workArea.trim();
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
      await this.prisma.account.update({
        where: { id: user.accountId },
        data: {
          phoneE164: normalized,
          // Collect now; verify in post-dashboard details setup.
          ...(normalized ? { phoneVerifiedAt: null } : {}),
        },
      });
    }

    return this.getOnboarding(user);
  }

  @Post("onboarding/complete")
  @HttpCode(200)
  async complete(@CurrentUser() user: AuthUser) {
    const draft = await this.getOnboarding(user);
    if (!draft.fullName || draft.fullName.trim().length < 2) {
      throw new BadRequestException({
        code: "SETUP_INCOMPLETE",
        message: "Add your name to finish.",
      });
    }
    if (!draft.phoneE164) {
      throw new BadRequestException({
        code: "SETUP_INCOMPLETE",
        message: "Add your phone number to finish.",
      });
    }
    if (!draft.persona) {
      throw new BadRequestException({
        code: "SETUP_INCOMPLETE",
        message: "Tell us who you are to finish.",
      });
    }
    if (draft.hasVehicle === null || draft.hasVehicle === undefined) {
      throw new BadRequestException({
        code: "SETUP_INCOMPLETE",
        message: "Tell us if you have a vehicle.",
      });
    }

    const isRider = draft.hasVehicle === false;

    await this.prisma.$transaction([
      this.prisma.profile.update({
        where: { accountId: user.accountId },
        data: {
          setupCompletedAt: new Date(),
          setupStep: "finish",
          ...(isRider
            ? {
                riderSetupCompletedAt: new Date(),
              }
            : {}),
        },
      }),
      this.prisma.account.update({
        where: { id: user.accountId },
        data: { onboardingState: OnboardingState.completed },
      }),
    ]);

    return this.auth.buildMe(user.accountId);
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
