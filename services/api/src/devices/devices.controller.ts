import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { TrustDeviceDto } from "../auth/auth.dto";
import { hashFingerprint } from "../common/crypto.util";

@Controller("v1/me/devices")
export class DevicesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@CurrentUser() user: AuthUser) {
    const items = await this.prisma.trustedDevice.findMany({
      where: { accountId: user.accountId, revokedAt: null },
      orderBy: { lastActiveAt: "desc" },
    });

    const current = await this.prisma.session.findUnique({
      where: { id: user.sessionId },
    });

    return {
      items: items.map((d) => ({
        id: d.id,
        label: d.label,
        trustedAt: d.trustedAt.toISOString(),
        lastActiveAt: d.lastActiveAt.toISOString(),
        isCurrent: current?.deviceId === d.id,
      })),
    };
  }

  @Post()
  async trust(@CurrentUser() user: AuthUser, @Body() body: TrustDeviceDto) {
    const fpHash = hashFingerprint(body.fingerprint);
    const label = body.label.slice(0, 64);

    const existing = await this.prisma.trustedDevice.findFirst({
      where: {
        accountId: user.accountId,
        deviceFingerprintHash: fpHash,
        revokedAt: null,
      },
    });

    const trusted =
      existing ??
      (await this.prisma.trustedDevice.create({
        data: {
          accountId: user.accountId,
          label,
          deviceFingerprintHash: fpHash,
        },
      }));

    if (existing) {
      await this.prisma.trustedDevice.update({
        where: { id: existing.id },
        data: { label, lastActiveAt: new Date() },
      });
    }

    await this.prisma.session.update({
      where: { id: user.sessionId },
      data: { deviceId: trusted.id },
    });

    const fresh = await this.prisma.trustedDevice.findUniqueOrThrow({
      where: { id: trusted.id },
    });

    return {
      id: fresh.id,
      label: fresh.label,
      trustedAt: fresh.trustedAt.toISOString(),
      lastActiveAt: fresh.lastActiveAt.toISOString(),
      isCurrent: true,
    };
  }

  @Delete(":deviceId")
  @HttpCode(204)
  async revoke(
    @CurrentUser() user: AuthUser,
    @Param("deviceId") deviceId: string,
  ) {
    await this.prisma.trustedDevice.updateMany({
      where: { id: deviceId, accountId: user.accountId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
