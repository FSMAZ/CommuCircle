import { Body, Controller, Get, Patch } from "@nestjs/common";
import { IsBoolean, IsObject, IsOptional } from "class-validator";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { PrismaService } from "../prisma/prisma.service";
import { parseCategoryPrefs } from "../notifications/notification.policy";
import { PreferenceCategory } from "../notifications/notification.types";

class PatchSettingsDto {
  @IsOptional()
  @IsBoolean()
  notificationsEnabled?: boolean;

  @IsOptional()
  @IsObject()
  notificationCategories?: Partial<Record<string, boolean>>;
}

const DEFAULT_CATEGORIES = {
  [PreferenceCategory.Messages]: true,
  [PreferenceCategory.Bookings]: true,
  [PreferenceCategory.Trips]: true,
  [PreferenceCategory.Payments]: true,
  [PreferenceCategory.Rewards]: true,
  [PreferenceCategory.Safety]: true,
  [PreferenceCategory.Premium]: true,
  [PreferenceCategory.System]: true,
};

@Controller("v1/me")
export class SettingsEntitlementsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("settings")
  async settings(@CurrentUser() user: AuthUser) {
    const profile = await this.prisma.profile.findUnique({
      where: { accountId: user.accountId },
    });
    return {
      notificationsEnabled: profile?.notificationsEnabled ?? true,
      notificationCategories: {
        ...DEFAULT_CATEGORIES,
        ...parseCategoryPrefs(profile?.notificationCategories),
      },
    };
  }

  @Patch("settings")
  async patchSettings(
    @CurrentUser() user: AuthUser,
    @Body() body: PatchSettingsDto,
  ) {
    const current = await this.prisma.profile.findUniqueOrThrow({
      where: { accountId: user.accountId },
    });
    const nextCategories = body.notificationCategories
      ? {
          ...DEFAULT_CATEGORIES,
          ...parseCategoryPrefs(current.notificationCategories),
          ...parseCategoryPrefs(body.notificationCategories),
        }
      : undefined;

    const profile = await this.prisma.profile.update({
      where: { accountId: user.accountId },
      data: {
        ...(body.notificationsEnabled !== undefined
          ? { notificationsEnabled: body.notificationsEnabled }
          : {}),
        ...(nextCategories ? { notificationCategories: nextCategories } : {}),
      },
    });
    return {
      notificationsEnabled: profile.notificationsEnabled ?? true,
      notificationCategories: {
        ...DEFAULT_CATEGORIES,
        ...parseCategoryPrefs(profile.notificationCategories),
      },
    };
  }

  @Get("entitlements")
  async entitlements(@CurrentUser() user: AuthUser) {
    const rows = await this.prisma.featureEntitlement.findMany({
      where: {
        accountId: user.accountId,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
    });
    const live_location = rows.some((r) => r.featureId === "live_location");
    return {
      features: { live_location },
      source: "database",
    };
  }
}
