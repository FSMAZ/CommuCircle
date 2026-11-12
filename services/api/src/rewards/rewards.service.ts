import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { NotificationService } from "../notifications/notification.service";
import { NotificationEventType } from "../notifications/notification.types";

const TRIP_COMPLETE_POINTS = 10;

@Injectable()
export class RewardsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
  ) {}

  async getAccount(accountId: string) {
    const row = await this.prisma.rewardAccount.findUnique({
      where: { accountId },
    });
    return { balance: row?.balance ?? 0 };
  }

  async ledger(accountId: string, take = 40) {
    const items = await this.prisma.rewardLedger.findMany({
      where: { accountId },
      orderBy: { createdAt: "desc" },
      take,
    });
    return {
      items: items.map((e) => ({
        id: e.id,
        delta: e.delta,
        reason: e.reason,
        createdAt: e.createdAt.toISOString(),
      })),
    };
  }

  async awardIdempotent(
    accountId: string,
    delta: number,
    reason: string,
    idempotencyKey: string,
  ) {
    if (delta === 0) return { awarded: false, balance: (await this.getAccount(accountId)).balance };

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.rewardLedger.findUnique({
        where: { idempotencyKey },
      });
      if (existing) {
        const account = await tx.rewardAccount.findUnique({
          where: { accountId },
        });
        return { awarded: false, balance: account?.balance ?? 0 };
      }

      await tx.rewardAccount.upsert({
        where: { accountId },
        create: { accountId, balance: delta, updatedAt: new Date() },
        update: { balance: { increment: delta } },
      });
      await tx.rewardLedger.create({
        data: { accountId, delta, reason, idempotencyKey },
      });
      const account = await tx.rewardAccount.findUniqueOrThrow({
        where: { accountId },
      });
      return { awarded: true, balance: account.balance };
    });
  }

  async awardTripCompletion(tripId: string, accountIds: string[]) {
    const unique = [...new Set(accountIds.filter(Boolean))];
    for (const accountId of unique) {
      const result = await this.awardIdempotent(
        accountId,
        TRIP_COMPLETE_POINTS,
        "trip_completed",
        `trip-complete:${tripId}:${accountId}`,
      );
      if (result.awarded) {
        await this.notifications.publish({
          accountId,
          type: NotificationEventType.REWARD_EARNED,
          idempotencyKey: `REWARD_EARNED:trip-complete:${tripId}:${accountId}`,
          referenceType: "trip",
          referenceId: tripId,
          vars: { detail: `${TRIP_COMPLETE_POINTS} points for a completed commute.` },
        });
      }
    }
  }

  async leaderboard(take = 20) {
    const items = await this.prisma.rewardAccount.findMany({
      orderBy: { balance: "desc" },
      take,
      include: { account: { include: { profile: true } } },
    });
    return {
      items: items.map((row, index) => ({
        rank: index + 1,
        displayName: row.account.profile?.displayName ?? "Member",
        avatarUrl: row.account.profile?.avatarUrl ?? null,
        balance: row.balance,
      })),
    };
  }
}
