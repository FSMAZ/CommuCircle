import { Injectable, Logger } from "@nestjs/common";
import { FirebaseAdminService } from "../firebase/firebase-admin.service";
import { PrismaService } from "../prisma/prisma.service";
import { androidChannelId, NotificationEventType } from "./notification.types";
import type { NotificationCategory } from "./notification.types";

const MAX_ATTEMPTS = 3;
const PERMANENT_CODES = new Set([
  "messaging/invalid-registration-token",
  "messaging/registration-token-not-registered",
  "messaging/invalid-argument",
]);

@Injectable()
export class FcmDeliveryService {
  private readonly log = new Logger(FcmDeliveryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly firebase: FirebaseAdminService,
  ) {}

  enqueue(notificationId: string) {
    setImmediate(() => {
      void this.deliver(notificationId, 0);
    });
  }

  private async deliver(notificationId: string, attempt: number) {
    const row = await this.prisma.appNotification.findUnique({
      where: { id: notificationId },
    });
    if (!row || row.deliveryStatus === "delivered") {
      return;
    }

    const devices = await this.prisma.pushDevice.findMany({
      where: { accountId: row.accountId, deactivatedAt: null },
      select: { id: true, token: true, platform: true },
    });
    if (devices.length === 0) {
      await this.prisma.appNotification.update({
        where: { id: row.id },
        data: { deliveryStatus: "skipped" },
      });
      return;
    }

    const messaging = this.firebase.tryMessaging();
    if (!messaging) {
      await this.prisma.appNotification.update({
        where: { id: row.id },
        data: { deliveryStatus: "skipped" },
      });
      return;
    }

    const channelId = androidChannelId(row.category as NotificationCategory);
    const data = {
      type: row.eventType,
      category: row.category,
      referenceType: row.referenceType ?? "",
      referenceId: row.referenceId ?? "",
      notificationId: row.id,
      shortTitle: row.title.slice(0, 80),
      shortBody: row.body.slice(0, 140),
    };

    // A new seat request rings the Captain's phone like an incoming call: the
    // mobile app draws a full-screen Accept/Decline alert itself, so this one is
    // sent data-only (a `notification` block would make Android show a plain
    // banner and skip the app's handler). Only mobile registers push tokens.
    const fullScreen = row.eventType === NotificationEventType.BOOKING_REQUESTED;

    try {
      const result = await messaging.sendEachForMulticast(
        fullScreen
          ? {
              tokens: devices.map((d) => d.token),
              data: { ...data, title: row.title, body: row.body, fullScreen: "1" },
              android: { priority: "high", ttl: 10 * 60 * 1000 },
            }
          : {
              tokens: devices.map((d) => d.token),
              notification: {
                title: row.title,
                body: row.body,
              },
              data,
              android: {
                priority:
                  row.priority === "CRITICAL" || row.priority === "HIGH"
                    ? "high"
                    : "normal",
                notification: {
                  channelId,
                },
              },
            },
      );

      const invalid: string[] = [];
      let delivered = 0;
      let transient = false;
      result.responses.forEach((response, index) => {
        if (response.success) {
          delivered += 1;
          return;
        }
        const code = response.error?.code ?? "";
        if (PERMANENT_CODES.has(code)) {
          const token = devices[index]?.token;
          if (token) invalid.push(token);
          return;
        }
        transient = true;
      });

      if (invalid.length > 0) {
        await this.prisma.pushDevice.updateMany({
          where: { token: { in: invalid } },
          data: { deactivatedAt: new Date() },
        });
      }

      if (delivered > 0 && !transient) {
        await this.prisma.appNotification.update({
          where: { id: row.id },
          data: {
            deliveryStatus: "delivered",
            deliveredAt: new Date(),
          },
        });
        return;
      }

      if (transient && attempt + 1 < MAX_ATTEMPTS) {
        const delay = 1000 * 2 ** attempt;
        setTimeout(() => {
          void this.deliver(notificationId, attempt + 1);
        }, delay);
        return;
      }

      await this.prisma.appNotification.update({
        where: { id: row.id },
        data: {
          deliveryStatus: delivered > 0 ? "delivered" : "failed",
          deliveredAt: delivered > 0 ? new Date() : null,
        },
      });
    } catch (error) {
      if (attempt + 1 < MAX_ATTEMPTS) {
        const delay = 1000 * 2 ** attempt;
        setTimeout(() => {
          void this.deliver(notificationId, attempt + 1);
        }, delay);
        return;
      }
      this.log.warn(`FCM delivery failed for notice ${row.id}`);
      await this.prisma.appNotification.update({
        where: { id: row.id },
        data: { deliveryStatus: "failed" },
      });
    }
  }
}
