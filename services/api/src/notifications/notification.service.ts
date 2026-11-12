import { Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import {
  RealtimeEvents,
  RealtimePublisher,
} from "../realtime/realtime.publisher";
import { FcmDeliveryService } from "./fcm-delivery.service";
import { allowsPush, parseCategoryPrefs } from "./notification.policy";
import { renderNotification } from "./notification.templates";
import {
  NotificationEventType,
  type NotificationEventType as EventType,
} from "./notification.types";

export type PublishInput = {
  accountId: string;
  type: EventType;
  idempotencyKey: string;
  referenceType?: string;
  referenceId?: string;
  vars?: Record<string, string>;
  /** Skip FCM when the recipient is already looking at this context. */
  skipPush?: boolean;
};

@Injectable()
export class NotificationService {
  private readonly log = new Logger(NotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimePublisher,
    private readonly delivery: FcmDeliveryService,
  ) {}

  async publish(input: PublishInput): Promise<void> {
    try {
      await this.publishInner(input);
    } catch (error) {
      this.log.warn(`Notification publish failed for ${input.type}`);
      void error;
    }
  }

  private async publishInner(input: PublishInput) {
    const rendered = renderNotification(
      input.type,
      input.vars ?? {},
      input.referenceId,
    );
    if (!rendered) {
      return;
    }

    const existing = await this.prisma.appNotification.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      select: { id: true },
    });
    if (existing) {
      return;
    }

    let row;
    try {
      row = await this.prisma.appNotification.create({
        data: {
          accountId: input.accountId,
          title: rendered.title,
          body: rendered.body,
          kind: rendered.kind,
          href: rendered.href,
          eventType: input.type,
          category: rendered.category,
          referenceType: input.referenceType ?? null,
          referenceId: input.referenceId ?? null,
          priority: rendered.priority,
          idempotencyKey: input.idempotencyKey,
          deliveryStatus: "pending",
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return;
      }
      throw error;
    }

    this.realtime.emitToUser(input.accountId, RealtimeEvents.notificationCreated, {
      id: row.id,
      type: row.eventType,
      category: row.category,
      referenceType: row.referenceType,
      referenceId: row.referenceId,
      title: row.title,
      body: row.body,
      href: row.href,
      createdAt: row.createdAt.toISOString(),
    });

    const profile = await this.prisma.profile.findUnique({
      where: { accountId: input.accountId },
      select: { notificationsEnabled: true, notificationCategories: true },
    });
    const prefs = {
      notificationsEnabled: profile?.notificationsEnabled ?? true,
      categories: parseCategoryPrefs(profile?.notificationCategories),
    };

    if (
      input.skipPush ||
      !allowsPush(input.type, rendered.category, prefs)
    ) {
      await this.prisma.appNotification.update({
        where: { id: row.id },
        data: { deliveryStatus: "skipped" },
      });
      return;
    }

    this.delivery.enqueue(row.id);
  }

  async list(accountId: string, cursor?: string, take = 20) {
    const limit = Math.min(Math.max(take, 1), 50);
    const items = await this.prisma.appNotification.findMany({
      where: {
        accountId,
        ...(cursor ? { createdAt: { lt: new Date(cursor) } } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: limit + 1,
    });
    const hasMore = items.length > limit;
    const page = hasMore ? items.slice(0, limit) : items;
    return {
      items: page.map((row) => this.serialize(row)),
      nextCursor: hasMore
        ? page[page.length - 1]?.createdAt.toISOString() ?? null
        : null,
    };
  }

  async unreadCount(accountId: string) {
    const count = await this.prisma.appNotification.count({
      where: { accountId, readAt: null },
    });
    return { count };
  }

  async getOwned(accountId: string, id: string) {
    const row = await this.prisma.appNotification.findFirst({
      where: { id, accountId },
    });
    return row ? this.serialize(row) : null;
  }

  async markRead(accountId: string, id: string) {
    const row = await this.prisma.appNotification.findFirst({
      where: { id, accountId },
    });
    if (!row) {
      return null;
    }
    if (row.readAt) {
      return this.serialize(row);
    }
    const updated = await this.prisma.appNotification.update({
      where: { id },
      data: { readAt: new Date() },
    });
    return this.serialize(updated);
  }

  async markAllRead(accountId: string) {
    await this.prisma.appNotification.updateMany({
      where: { accountId, readAt: null },
      data: { readAt: new Date() },
    });
    return this.unreadCount(accountId);
  }

  private serialize(row: {
    id: string;
    title: string;
    body: string;
    kind: string;
    href: string | null;
    eventType: string;
    category: string;
    referenceType: string | null;
    referenceId: string | null;
    priority: string;
    readAt: Date | null;
    createdAt: Date;
  }) {
    return {
      id: row.id,
      title: row.title,
      body: row.body,
      kind: row.kind,
      href: row.href,
      type: row.eventType,
      category: row.category,
      referenceType: row.referenceType,
      referenceId: row.referenceId,
      priority: row.priority,
      read: Boolean(row.readAt),
      createdAt: row.createdAt.toISOString(),
    };
  }
}

export { NotificationEventType };
