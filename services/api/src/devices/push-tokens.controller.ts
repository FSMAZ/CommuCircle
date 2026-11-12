import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Param,
  Post,
} from "@nestjs/common";
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from "class-validator";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { PrismaService } from "../prisma/prisma.service";

class RegisterPushDto {
  @IsString()
  @MinLength(8)
  @MaxLength(4096)
  token!: string;

  @IsIn(["android", "ios"])
  platform!: "android" | "ios";

  @IsOptional()
  @IsString()
  @MaxLength(32)
  appVersion?: string;
}

@Controller("v1/me/push-tokens")
export class PushTokensController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  @HttpCode(200)
  async register(@CurrentUser() user: AuthUser, @Body() body: RegisterPushDto) {
    const token = body.token.trim();
    const row = await this.prisma.pushDevice.upsert({
      where: { token },
      create: {
        accountId: user.accountId,
        token,
        platform: body.platform,
        appVersion: body.appVersion?.trim() || null,
        lastSeenAt: new Date(),
        deactivatedAt: null,
      },
      update: {
        accountId: user.accountId,
        platform: body.platform,
        appVersion: body.appVersion?.trim() || null,
        lastSeenAt: new Date(),
        deactivatedAt: null,
      },
    });
    return { id: row.id, platform: row.platform, registered: true };
  }

  @Delete(":token")
  @HttpCode(200)
  async remove(@CurrentUser() user: AuthUser, @Param("token") token: string) {
    await this.prisma.pushDevice.deleteMany({
      where: { accountId: user.accountId, token },
    });
    return { ok: true };
  }
}
