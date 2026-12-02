import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { RealtimePublisher } from "../realtime/realtime.publisher";
import { RealtimeEvents } from "../realtime/realtime.publisher";
import { encryptChatBody } from "../common/chat-crypto";

@Injectable()
export class ConnectSchedulingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimePublisher,
  ) {}

  async create(
    accountId: string,
    input: {
      title: string;
      timezone?: string;
      kind?: string;
      startsAt: string;
      endsAt: string;
      recurrence?: string;
      locationLabel?: string;
    },
  ) {
    const title = input.title?.trim();
    if (!title || title.length > 120) {
      throw new BadRequestException({
        code: "INVALID_TITLE",
        message: "Title is required (max 120).",
      });
    }
    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
      throw new BadRequestException({
        code: "INVALID_TIME",
        message: "startsAt/endsAt must be ISO timestamps.",
      });
    }
    if (endsAt <= startsAt) {
      throw new BadRequestException({
        code: "INVALID_RANGE",
        message: "endsAt must be after startsAt.",
      });
    }
    const row = await this.prisma.connectSchedule.create({
      data: {
        ownerAccountId: accountId,
        title,
        timezone: input.timezone?.trim() || "Asia/Karachi",
        kind: input.kind?.trim() || "availability",
        startsAt,
        endsAt,
        recurrence: input.recurrence?.trim() || null,
        locationLabel: input.locationLabel?.trim().slice(0, 200) || null,
      },
    });
    return this.serializeSchedule(row);
  }

  async listMine(accountId: string) {
    const items = await this.prisma.connectSchedule.findMany({
      where: { ownerAccountId: accountId, status: "active" },
      orderBy: { startsAt: "asc" },
      take: 100,
    });
    return { items: items.map((r) => this.serializeSchedule(r)) };
  }

  async shareToConversation(
    accountId: string,
    scheduleId: string,
    conversationId: string,
  ) {
    const schedule = await this.prisma.connectSchedule.findUnique({
      where: { id: scheduleId },
    });
    if (!schedule || schedule.ownerAccountId !== accountId) {
      throw new NotFoundException({
        code: "SCHEDULE_NOT_FOUND",
        message: "Schedule not found.",
      });
    }
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
    });
    if (!conversation) {
      throw new NotFoundException({
        code: "CONVERSATION_NOT_FOUND",
        message: "Conversation not found.",
      });
    }
    if (
      conversation.riderAccountId !== accountId &&
      conversation.driverAccountId !== accountId
    ) {
      throw new ForbiddenException({
        code: "NOT_PARTICIPANT",
        message: "You are not part of this conversation.",
      });
    }

    const card = this.serializeSchedule(schedule);
    const message = await this.prisma.$transaction(async (tx) => {
      const bumped = await tx.conversation.update({
        where: { id: conversationId },
        data: { messageSeq: { increment: 1 }, updatedAt: new Date() },
        select: { messageSeq: true },
      });
      const msg = await tx.chatMessage.create({
        data: {
          conversationId,
          senderAccountId: accountId,
          body: encryptChatBody(`Schedule: ${schedule.title}`),
          type: "schedule",
          seq: bumped.messageSeq,
          metadata: { schedule: card },
        },
        include: { sender: { include: { profile: true } } },
      });
      await tx.connectScheduleShare.create({
        data: {
          scheduleId,
          conversationId,
          messageId: msg.id,
          sharedByAccountId: accountId,
          permission: "view",
          response: "pending",
        },
      });
      return msg;
    });

    const payload = {
      id: message.id,
      body: `Schedule: ${schedule.title}`,
      createdAt: message.createdAt.toISOString(),
      senderAccountId: accountId,
      senderName: message.sender.profile?.displayName ?? "Member",
      conversationId,
      type: "schedule",
      metadata: { schedule: card },
      mine: true,
    };
    this.realtime.emitToUsers(
      [conversation.riderAccountId, conversation.driverAccountId],
      RealtimeEvents.messageCreated,
      payload,
    );
    return payload;
  }

  async respond(
    accountId: string,
    shareId: string,
    response: "accepted" | "declined",
  ) {
    const share = await this.prisma.connectScheduleShare.findUnique({
      where: { id: shareId },
      include: { schedule: true },
    });
    if (!share || share.revokedAt) {
      throw new NotFoundException({
        code: "SHARE_NOT_FOUND",
        message: "Share not found.",
      });
    }
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: share.conversationId },
    });
    if (
      !conversation ||
      (conversation.riderAccountId !== accountId &&
        conversation.driverAccountId !== accountId)
    ) {
      throw new ForbiddenException({
        code: "NOT_PARTICIPANT",
        message: "Not allowed.",
      });
    }
    if (share.sharedByAccountId === accountId) {
      throw new BadRequestException({
        code: "OWNER_CANNOT_RESPOND",
        message: "Owner cannot accept their own share.",
      });
    }
    const updated = await this.prisma.connectScheduleShare.update({
      where: { id: shareId },
      data: { response, respondedAt: new Date() },
      include: { schedule: true },
    });
    return {
      id: updated.id,
      response: updated.response,
      schedule: this.serializeSchedule(updated.schedule),
    };
  }

  async revoke(accountId: string, shareId: string) {
    const share = await this.prisma.connectScheduleShare.findUnique({
      where: { id: shareId },
    });
    if (!share || share.sharedByAccountId !== accountId) {
      throw new NotFoundException({
        code: "SHARE_NOT_FOUND",
        message: "Share not found.",
      });
    }
    await this.prisma.connectScheduleShare.update({
      where: { id: shareId },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }

  async calendar(accountId: string, fromIso?: string, toIso?: string) {
    const from = fromIso ? new Date(fromIso) : new Date();
    const to = toIso
      ? new Date(toIso)
      : new Date(from.getTime() + 30 * 24 * 3600 * 1000);
    const owned = await this.prisma.connectSchedule.findMany({
      where: {
        ownerAccountId: accountId,
        status: "active",
        startsAt: { lte: to },
        endsAt: { gte: from },
      },
      orderBy: { startsAt: "asc" },
    });
    const convos = await this.prisma.conversation.findMany({
      where: {
        OR: [
          { riderAccountId: accountId },
          { driverAccountId: accountId },
        ],
      },
      select: { id: true },
    });
    const conversationIds = convos.map((c) => c.id);
    const shared =
      conversationIds.length === 0
        ? []
        : await this.prisma.connectScheduleShare.findMany({
            where: {
              conversationId: { in: conversationIds },
              revokedAt: null,
              response: { in: ["accepted", "pending"] },
              schedule: {
                startsAt: { lte: to },
                endsAt: { gte: from },
              },
            },
            include: { schedule: true },
          });
    const sharedItems = shared
      .filter((s) => s.schedule.ownerAccountId !== accountId)
      .map((s) => this.serializeSchedule(s.schedule));
    return {
      items: [
        ...owned.map((r) => this.serializeSchedule(r)),
        ...sharedItems,
      ],
    };
  }

  private serializeSchedule(row: {
    id: string;
    title: string;
    timezone: string;
    kind: string;
    startsAt: Date;
    endsAt: Date;
    recurrence: string | null;
    locationLabel: string | null;
    status: string;
    ownerAccountId: string;
  }) {
    return {
      id: row.id,
      title: row.title,
      timezone: row.timezone,
      kind: row.kind,
      startsAt: row.startsAt.toISOString(),
      endsAt: row.endsAt.toISOString(),
      recurrence: row.recurrence,
      locationLabel: row.locationLabel,
      status: row.status,
      ownerAccountId: row.ownerAccountId,
      day: row.startsAt.toLocaleDateString("en-PK", {
        weekday: "long",
        timeZone: row.timezone,
      }),
    };
  }
}
