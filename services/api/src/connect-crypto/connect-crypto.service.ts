import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

export type RegisterDeviceInput = {
  deviceId: string;
  label?: string;
  identityKeyPub: string;
  signedPrekeyPub: string;
  signedPrekeyId: number;
  signedPrekeySig: string;
  oneTimePrekeys?: Array<{ id: number; pub: string }>;
};

@Injectable()
export class ConnectCryptoService {
  constructor(private readonly prisma: PrismaService) {}

  private assertPub(value: string, field: string) {
    const v = value?.trim();
    if (!v || v.length < 16 || v.length > 4096) {
      throw new BadRequestException({
        code: "INVALID_KEY_MATERIAL",
        message: `${field} is required (public key material only).`,
      });
    }
    if (v.includes("PRIVATE") || v.toLowerCase().includes("private")) {
      throw new BadRequestException({
        code: "PRIVATE_KEY_REJECTED",
        message: "Private keys must never be uploaded.",
      });
    }
    return v;
  }

  async register(accountId: string, input: RegisterDeviceInput) {
    const deviceId = input.deviceId?.trim();
    if (!deviceId || deviceId.length > 128) {
      throw new BadRequestException({
        code: "INVALID_DEVICE_ID",
        message: "deviceId is required.",
      });
    }
    const identityKeyPub = this.assertPub(input.identityKeyPub, "identityKeyPub");
    const signedPrekeyPub = this.assertPub(
      input.signedPrekeyPub,
      "signedPrekeyPub",
    );
    const signedPrekeySig = this.assertPub(
      input.signedPrekeySig,
      "signedPrekeySig",
    );
    if (!Number.isInteger(input.signedPrekeyId) || input.signedPrekeyId < 0) {
      throw new BadRequestException({
        code: "INVALID_PREKEY_ID",
        message: "signedPrekeyId must be a non-negative integer.",
      });
    }
    const otks = (input.oneTimePrekeys ?? [])
      .slice(0, 100)
      .map((k) => ({
        id: k.id,
        pub: this.assertPub(k.pub, "oneTimePrekey.pub"),
      }));

    const row = await this.prisma.connectCryptoDevice.upsert({
      where: {
        accountId_deviceId: { accountId, deviceId },
      },
      create: {
        accountId,
        deviceId,
        label: input.label?.trim().slice(0, 80) || null,
        identityKeyPub,
        signedPrekeyPub,
        signedPrekeyId: input.signedPrekeyId,
        signedPrekeySig,
        oneTimePrekeyCount: otks.length,
        oneTimePrekeys: otks,
        revokedAt: null,
        lastSeenAt: new Date(),
      },
      update: {
        label: input.label?.trim().slice(0, 80) || null,
        identityKeyPub,
        signedPrekeyPub,
        signedPrekeyId: input.signedPrekeyId,
        signedPrekeySig,
        oneTimePrekeyCount: otks.length,
        oneTimePrekeys: otks,
        revokedAt: null,
        lastSeenAt: new Date(),
      },
    });

    return this.serialize(row);
  }

  async listMine(accountId: string) {
    const rows = await this.prisma.connectCryptoDevice.findMany({
      where: { accountId, revokedAt: null },
      orderBy: { lastSeenAt: "desc" },
    });
    return { items: rows.map((r) => this.serialize(r)) };
  }

  async bundleForAccount(requesterId: string, targetAccountId: string) {
    if (requesterId === targetAccountId) {
      return this.listMine(requesterId);
    }
    const shared = await this.prisma.conversation.findFirst({
      where: {
        OR: [
          {
            riderAccountId: requesterId,
            driverAccountId: targetAccountId,
          },
          {
            driverAccountId: requesterId,
            riderAccountId: targetAccountId,
          },
        ],
      },
      select: { id: true },
    });
    if (!shared) {
      throw new NotFoundException({
        code: "PEER_NOT_FOUND",
        message: "No shared conversation with this account.",
      });
    }
    const rows = await this.prisma.connectCryptoDevice.findMany({
      where: { accountId: targetAccountId, revokedAt: null },
      orderBy: { lastSeenAt: "desc" },
      take: 10,
    });
    return {
      accountId: targetAccountId,
      items: rows.map((r) => this.serialize(r, true)),
    };
  }

  async revoke(accountId: string, deviceId: string) {
    const row = await this.prisma.connectCryptoDevice.findUnique({
      where: { accountId_deviceId: { accountId, deviceId } },
    });
    if (!row) {
      throw new NotFoundException({
        code: "DEVICE_NOT_FOUND",
        message: "Device not found.",
      });
    }
    await this.prisma.connectCryptoDevice.update({
      where: { id: row.id },
      data: { revokedAt: new Date(), oneTimePrekeys: [] },
    });
    return { ok: true, deviceId };
  }

  private serialize(
    row: {
      id: string;
      deviceId: string;
      label: string | null;
      identityKeyPub: string;
      signedPrekeyPub: string;
      signedPrekeyId: number;
      signedPrekeySig: string;
      oneTimePrekeyCount: number;
      oneTimePrekeys: unknown;
      verifiedAt: Date | null;
      revokedAt: Date | null;
      lastSeenAt: Date;
      createdAt: Date;
    },
    consumeHint = false,
  ) {
    return {
      id: row.id,
      deviceId: row.deviceId,
      label: row.label,
      identityKeyPub: row.identityKeyPub,
      signedPrekeyPub: row.signedPrekeyPub,
      signedPrekeyId: row.signedPrekeyId,
      signedPrekeySig: row.signedPrekeySig,
      oneTimePrekeyCount: row.oneTimePrekeyCount,
      oneTimePrekeys: consumeHint ? row.oneTimePrekeys : undefined,
      verifiedAt: row.verifiedAt?.toISOString() ?? null,
      revokedAt: row.revokedAt?.toISOString() ?? null,
      lastSeenAt: row.lastSeenAt.toISOString(),
      createdAt: row.createdAt.toISOString(),
      e2eeStatus: "keys_registered_not_production_reviewed" as const,
    };
  }
}
