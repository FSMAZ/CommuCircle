import { BadRequestException, Injectable } from "@nestjs/common";
import { randomBytes } from "crypto";
import { PrismaService } from "../prisma/prisma.service";
import { RewardsService } from "../rewards/rewards.service";
import { NotificationService } from "../notifications/notification.service";
import { NotificationEventType } from "../notifications/notification.types";

@Injectable()
export class ReferralsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rewards: RewardsService,
    private readonly notifications: NotificationService,
  ) {}

  async ensureCode(accountId: string) {
    const existing = await this.prisma.referralCode.findUnique({
      where: { accountId },
    });
    if (existing) return existing;
    for (let i = 0; i < 8; i++) {
      const code = randomBytes(4).toString("hex").toUpperCase();
      try {
        return await this.prisma.referralCode.create({
          data: { accountId, code },
        });
      } catch {
        continue;
      }
    }
    throw new BadRequestException({
      code: "REFERRAL_CODE_FAILED",
      message: "Could not create a referral code.",
    });
  }

  async mine(accountId: string) {
    const row = await this.ensureCode(accountId);
    const attributed = await this.prisma.referralAttribution.count({
      where: { referrerAccountId: accountId },
    });
    return {
      code: row.code,
      attributed,
    };
  }

  async attributeNewAccount(referredAccountId: string, rawCode?: string) {
    const code = rawCode?.trim().toUpperCase();
    if (!code) {
      await this.ensureCode(referredAccountId);
      return;
    }
    const referrer = await this.prisma.referralCode.findUnique({
      where: { code },
    });
    if (!referrer || referrer.accountId === referredAccountId) {
      await this.ensureCode(referredAccountId);
      return;
    }
    await this.prisma.referralAttribution.create({
      data: {
        referrerAccountId: referrer.accountId,
        referredAccountId,
      },
    });
    await this.ensureCode(referredAccountId);
    await this.notifications.publish({
      accountId: referrer.accountId,
      type: NotificationEventType.REFERRAL_JOINED,
      idempotencyKey: `REFERRAL_JOINED:${referredAccountId}`,
      referenceType: "account",
      referenceId: referredAccountId,
    });
  }

  async qualifyOnboardingComplete(referredAccountId: string) {
    const row = await this.prisma.referralAttribution.findUnique({
      where: { referredAccountId },
    });
    if (!row || row.qualifiedAt) return;
    await this.prisma.referralAttribution.update({
      where: { id: row.id },
      data: { qualifiedAt: new Date() },
    });
    const referrerAward = await this.rewards.awardIdempotent(
      row.referrerAccountId,
      25,
      "referral_qualified",
      `referral-qualified:${row.id}`,
    );
    const welcomeAward = await this.rewards.awardIdempotent(
      referredAccountId,
      10,
      "referral_welcome",
      `referral-welcome:${row.id}`,
    );
    if (referrerAward.awarded) {
      await this.notifications.publish({
        accountId: row.referrerAccountId,
        type: NotificationEventType.REFERRAL_QUALIFIED,
        idempotencyKey: `REFERRAL_QUALIFIED:${row.id}`,
        referenceType: "referral",
        referenceId: row.id,
      });
      await this.notifications.publish({
        accountId: row.referrerAccountId,
        type: NotificationEventType.REFERRAL_REWARDED,
        idempotencyKey: `REFERRAL_REWARDED:${row.id}:referrer`,
        referenceType: "referral",
        referenceId: row.id,
      });
    }
    if (welcomeAward.awarded) {
      await this.notifications.publish({
        accountId: referredAccountId,
        type: NotificationEventType.REFERRAL_REWARDED,
        idempotencyKey: `REFERRAL_REWARDED:${row.id}:referred`,
        referenceType: "referral",
        referenceId: row.id,
      });
    }
  }
}
