import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class BlocksService {
  constructor(private readonly prisma: PrismaService) {}

  async isBlockedEitherWay(a: string, b: string): Promise<boolean> {
    if (!a || !b || a === b) return false;
    const row = await this.prisma.accountBlock.findFirst({
      where: {
        OR: [
          { blockerAccountId: a, blockedAccountId: b },
          { blockerAccountId: b, blockedAccountId: a },
        ],
      },
      select: { id: true },
    });
    return Boolean(row);
  }

  async assertNotBlocked(a: string, b: string) {
    if (await this.isBlockedEitherWay(a, b)) {
      throw new BadRequestException({
        code: "BLOCKED",
        message: "This action is not available with this member.",
      });
    }
  }

  async blockedPeerIds(accountId: string): Promise<Set<string>> {
    const rows = await this.prisma.accountBlock.findMany({
      where: {
        OR: [
          { blockerAccountId: accountId },
          { blockedAccountId: accountId },
        ],
      },
      select: { blockerAccountId: true, blockedAccountId: true },
    });
    return new Set(
      rows.map((r) =>
        r.blockerAccountId === accountId
          ? r.blockedAccountId
          : r.blockerAccountId,
      ),
    );
  }

  async block(blockerAccountId: string, blockedAccountId: string) {
    if (blockerAccountId === blockedAccountId) {
      throw new BadRequestException({
        code: "CANNOT_BLOCK_SELF",
        message: "You cannot block yourself.",
      });
    }
    const exists = await this.prisma.account.findUnique({
      where: { id: blockedAccountId },
      select: { id: true },
    });
    if (!exists) {
      throw new NotFoundException({
        code: "ACCOUNT_NOT_FOUND",
        message: "Member not found.",
      });
    }
    const row = await this.prisma.accountBlock.upsert({
      where: {
        blockerAccountId_blockedAccountId: {
          blockerAccountId,
          blockedAccountId,
        },
      },
      create: { blockerAccountId, blockedAccountId },
      update: {},
    });
    return { id: row.id, blockedAccountId, createdAt: row.createdAt.toISOString() };
  }

  async unblock(blockerAccountId: string, blockedAccountId: string) {
    await this.prisma.accountBlock.deleteMany({
      where: { blockerAccountId, blockedAccountId },
    });
    return { ok: true };
  }

  async list(blockerAccountId: string) {
    const items = await this.prisma.accountBlock.findMany({
      where: { blockerAccountId },
      include: { blocked: { include: { profile: true } } },
      orderBy: { createdAt: "desc" },
    });
    return {
      items: items.map((b) => ({
        id: b.id,
        blockedAccountId: b.blockedAccountId,
        displayName: b.blocked.profile?.displayName ?? "Member",
        createdAt: b.createdAt.toISOString(),
      })),
    };
  }
}
