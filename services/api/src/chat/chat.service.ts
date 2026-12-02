import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { DailyRouteStatus, RideRequestStatus } from "@prisma/client";
import { assertRateLimit } from "../common/simple-rate-limit";
import { BlocksService } from "../blocks/blocks.service";
import { PrismaService } from "../prisma/prisma.service";
import {
  RealtimeEvents,
  RealtimePublisher,
} from "../realtime/realtime.publisher";
import { NotificationService } from "../notifications/notification.service";
import { NotificationEventType } from "../notifications/notification.types";
import {
  assertSafeChatBody,
  sanitizeChatBody,
} from "../common/chat-sanitize";
import {
  decryptChatBody,
  encryptChatBody,
} from "../common/chat-crypto";
import { assertChatParticipant } from "./chat-access-policy";

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly blocks: BlocksService,
    private readonly realtime: RealtimePublisher,
    private readonly notifications: NotificationService,
  ) {}

  private async assertConversationAccess(
    accountId: string,
    conversation: {
      riderAccountId: string;
      driverAccountId: string;
      rideRequestId: string | null;
    },
  ) {
    if (
      conversation.riderAccountId !== accountId &&
      conversation.driverAccountId !== accountId
    ) {
      throw new ForbiddenException({
        code: "NOT_PARTICIPANT",
        message: "You are not part of this conversation.",
      });
    }
    await this.blocks.assertNotBlocked(
      conversation.riderAccountId,
      conversation.driverAccountId,
    );
    if (!conversation.rideRequestId) return;
    const req = await this.prisma.rideRequest.findUnique({
      where: { id: conversation.rideRequestId },
    });
    if (!req) {
      throw new NotFoundException({
        code: "REQUEST_NOT_FOUND",
        message: "Seat request not found.",
      });
    }
    assertChatParticipant(req, accountId);
  }

  private async requireOpenChat(
    accountId: string,
    rideRequestId: string,
  ) {
    const req = await this.prisma.rideRequest.findUnique({
      where: { id: rideRequestId },
    });
    if (!req) {
      throw new NotFoundException({
        code: "REQUEST_NOT_FOUND",
        message: "Seat request not found.",
      });
    }
    assertChatParticipant(req, accountId);
    await this.blocks.assertNotBlocked(req.riderAccountId, req.driverAccountId);
    return req;
  }

  async getOrCreateForRequest(accountId: string, rideRequestId: string) {
    const req = await this.requireOpenChat(accountId, rideRequestId);
    const conversation = await this.prisma.conversation.upsert({
      where: { rideRequestId },
      create: {
        rideRequestId,
        riderAccountId: req.riderAccountId,
        driverAccountId: req.driverAccountId,
      },
      update: {},
    });
    return this.serializeConversation(conversation.id, accountId);
  }

  /** Open the one direct thread with the owner of a route you can see. */
  async openForRoute(accountId: string, routeId: string) {
    const limit = assertRateLimit(`chat-open:${accountId}`, 30, 60_000);
    if (!limit.ok) {
      throw new BadRequestException({
        code: "RATE_LIMITED",
        message: `Slow down — try again in ${limit.retryAfterSec}s.`,
      });
    }
    // Discovery peers pass DailyRoute ids; corridor drafts may pass CommuteRoute ids.
    const daily = await this.prisma.dailyRoute.findFirst({
      where: { id: routeId, status: DailyRouteStatus.active },
      select: { accountId: true },
    });
    const commute = daily
      ? null
      : await this.prisma.commuteRoute.findFirst({
          where: { id: routeId, status: DailyRouteStatus.active },
          select: { accountId: true },
        });
    const peerAccountId = daily?.accountId ?? commute?.accountId ?? null;
    if (!peerAccountId) {
      throw new NotFoundException({
        code: "ROUTE_NOT_FOUND",
        message: "That person is not available to contact.",
      });
    }
    if (peerAccountId === accountId) {
      throw new BadRequestException({
        code: "SELF_CONTACT",
        message: "You cannot contact yourself.",
      });
    }
    await this.blocks.assertNotBlocked(accountId, peerAccountId);
    const [low, high] =
      accountId < peerAccountId
        ? [accountId, peerAccountId]
        : [peerAccountId, accountId];
    const wherePair = {
      rideRequestId: null,
      riderAccountId: low,
      driverAccountId: high,
    };
    const existing = await this.prisma.conversation.findFirst({
      where: wherePair,
      select: { id: true },
    });
    let conversation = existing;
    if (!conversation) {
      try {
        conversation = await this.prisma.conversation.create({
          data: {
            riderAccountId: low,
            driverAccountId: high,
          },
          select: { id: true },
        });
      } catch {
        conversation = await this.prisma.conversation.findFirst({
          where: wherePair,
          select: { id: true },
        });
      }
    }
    if (!conversation) {
      throw new BadRequestException({
        code: "CHAT_UNAVAILABLE",
        message: "Couldn’t open this chat. Try again.",
      });
    }
    return this.serializeConversation(conversation.id, accountId);
  }

  async sendMessage(
    accountId: string,
    conversationId: string,
    body: string,
    opts?: { clientMessageId?: string; replyToId?: string },
  ) {
    const limit = assertRateLimit(`chat:${accountId}`, 40, 60_000);
    if (!limit.ok) {
      throw new BadRequestException({
        code: "RATE_LIMITED",
        message: `Slow down — try again in ${limit.retryAfterSec}s.`,
      });
    }
    const text = sanitizeChatBody(body);
    if (!text) {
      throw new BadRequestException({
        code: "INVALID_MESSAGE",
        message: "Message must be 1–2000 characters.",
      });
    }
    try {
      assertSafeChatBody(text);
    } catch {
      throw new BadRequestException({
        code: "INVALID_MESSAGE",
        message: "Message contains disallowed content.",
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
    await this.assertConversationAccess(accountId, conversation);

    const clientMessageId = opts?.clientMessageId?.trim() || undefined;
    if (clientMessageId) {
      const existing = await this.prisma.chatMessage.findFirst({
        where: {
          conversationId,
          senderAccountId: accountId,
          clientMessageId,
        },
        include: {
          sender: { include: { profile: true } },
          reactions: true,
        },
      });
      if (existing) {
        return {
          ...this.serializeMessage(existing, accountId),
          deduped: true,
        };
      }
    }

    if (opts?.replyToId) {
      const parent = await this.prisma.chatMessage.findFirst({
        where: { id: opts.replyToId, conversationId, deletedAt: null },
        select: { id: true },
      });
      if (!parent) {
        throw new BadRequestException({
          code: "REPLY_TARGET_INVALID",
          message: "Reply target not found in this conversation.",
        });
      }
    }

    let message;
    try {
      message = await this.prisma.$transaction(async (tx) => {
        const bumped = await tx.conversation.update({
          where: { id: conversationId },
          data: { messageSeq: { increment: 1 }, updatedAt: new Date() },
          select: { messageSeq: true },
        });
        return tx.chatMessage.create({
          data: {
            conversationId,
            senderAccountId: accountId,
            body: encryptChatBody(text),
            clientMessageId: clientMessageId ?? null,
            type: "text",
            replyToId: opts?.replyToId ?? null,
            seq: bumped.messageSeq,
          },
          include: {
            sender: { include: { profile: true } },
            reactions: true,
            replyTo: {
              select: {
                id: true,
                body: true,
                senderAccountId: true,
                deletedAt: true,
              },
            },
          },
        });
      });
    } catch (err) {
      // Concurrent retry with same clientMessageId
      if (clientMessageId && (err as { code?: string })?.code === "P2002") {
        const existing = await this.prisma.chatMessage.findFirst({
          where: {
            conversationId,
            senderAccountId: accountId,
            clientMessageId,
          },
          include: {
            sender: { include: { profile: true } },
            reactions: true,
            replyTo: {
              select: {
                id: true,
                body: true,
                senderAccountId: true,
                deletedAt: true,
              },
            },
          },
        });
        if (existing) {
          return {
            ...this.serializeMessage(existing, accountId),
            deduped: true,
          };
        }
      }
      throw err;
    }

    const payload = this.serializeMessage(message, accountId);
    this.realtime.emitToRoom(
      `conversation:${conversationId}`,
      RealtimeEvents.messageCreated,
      payload,
    );
    this.realtime.emitToUsers(
      [conversation.riderAccountId, conversation.driverAccountId],
      RealtimeEvents.messageCreated,
      payload,
    );

    const recipientId =
      message.senderAccountId === conversation.riderAccountId
        ? conversation.driverAccountId
        : conversation.riderAccountId;
    const inConversation = await this.realtime.isUserInRoom(
      recipientId,
      `conversation:${conversationId}`,
    );
    await this.notifications.publish({
      accountId: recipientId,
      type: NotificationEventType.NEW_MESSAGE,
      idempotencyKey: `NEW_MESSAGE:${message.id}`,
      referenceType: "booking",
      referenceId: conversation.rideRequestId ?? conversation.id,
      vars: {
        actorName: message.sender.profile?.displayName?.split(" ")[0] || "Someone",
      },
      skipPush: inConversation,
    });

    return payload;
  }

  async listConversations(accountId: string) {
    const items = await this.prisma.conversation.findMany({
      where: {
        OR: [
          {
            rideRequestId: null,
            OR: [
              { riderAccountId: accountId },
              { driverAccountId: accountId },
            ],
          },
          {
            OR: [
              { riderAccountId: accountId },
              { driverAccountId: accountId },
            ],
            rideRequest: {
              status: {
                in: [RideRequestStatus.pending, RideRequestStatus.accepted],
              },
            },
          },
        ],
      },
      include: {
        rider: { include: { profile: true } },
        driver: { include: { profile: true } },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 50,
    });
    return {
      items: items.map((c) => {
        const peer =
          c.riderAccountId === accountId ? c.driver.profile : c.rider.profile;
        const lastRead =
          c.riderAccountId === accountId
            ? c.riderLastReadAt
            : c.driverLastReadAt;
        const last = c.messages[0];
        const unread =
          last && (!lastRead || last.createdAt > lastRead) && last.senderAccountId !== accountId
            ? 1
            : 0;
        return {
          id: c.id,
          rideRequestId: c.rideRequestId,
          peerName: peer?.displayName ?? "Member",
          peerAvatarUrl: peer?.avatarUrl ?? null,
          lastBody: last ? previewBody(last.body) : null,
          lastAt: last?.createdAt.toISOString() ?? c.updatedAt.toISOString(),
          unread,
        };
      }),
    };
  }

  async listMessages(
    accountId: string,
    conversationId: string,
    cursor?: string,
    take = 50,
    q?: string,
  ) {
    // Single membership check (avoids extra ride-request round-trip for inbox history).
    const conversation = await this.prisma.conversation.findFirst({
      where: {
        id: conversationId,
        OR: [
          { riderAccountId: accountId },
          { driverAccountId: accountId },
        ],
      },
      select: {
        id: true,
        riderAccountId: true,
        driverAccountId: true,
        rideRequestId: true,
      },
    });
    if (!conversation) {
      throw new NotFoundException({
        code: "CONVERSATION_NOT_FOUND",
        message: "Conversation not found.",
      });
    }
    await this.assertConversationAccess(accountId, conversation);

    const limit = Math.min(100, Math.max(1, take));
    const query = q?.trim();
    const latest = await this.prisma.chatMessage.findMany({
      where: {
        conversationId,
        deletedAt: null,
        ...(cursor ? { createdAt: { lt: new Date(cursor) } } : {}),
        // At-rest ciphertext cannot be searched server-side when encrypted;
        // plaintext / unencrypted-legacy bodies can use contains.
        ...(query && !process.env.CHAT_ENCRYPTION_KEY?.trim()
          ? { body: { contains: query, mode: "insensitive" as const } }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        body: true,
        createdAt: true,
        senderAccountId: true,
        clientMessageId: true,
        type: true,
        replyToId: true,
        editedAt: true,
        deletedAt: true,
        deletedScope: true,
        seq: true,
        metadata: true,
        sender: { select: { profile: { select: { displayName: true } } } },
        reactions: { select: { emoji: true, accountId: true } },
        replyTo: {
          select: {
            id: true,
            body: true,
            senderAccountId: true,
            deletedAt: true,
          },
        },
      },
    });
    const messages = latest.slice().reverse();
    return {
      conversationId,
      items: messages.map((m) => this.serializeMessage(m, accountId)),
      nextCursor:
        latest.length === limit
          ? latest[latest.length - 1]?.createdAt.toISOString()
          : null,
      searchApplied: Boolean(query && !process.env.CHAT_ENCRYPTION_KEY?.trim()),
    };
  }

  async editMessage(
    accountId: string,
    conversationId: string,
    messageId: string,
    body: string,
  ) {
    const text = sanitizeChatBody(body);
    if (!text) {
      throw new BadRequestException({
        code: "INVALID_MESSAGE",
        message: "Message must be 1–2000 characters.",
      });
    }
    try {
      assertSafeChatBody(text);
    } catch {
      throw new BadRequestException({
        code: "INVALID_MESSAGE",
        message: "Message contains disallowed content.",
      });
    }

    const conversation = await this.requireConversation(conversationId);
    await this.assertConversationAccess(accountId, conversation);

    const existing = await this.prisma.chatMessage.findFirst({
      where: { id: messageId, conversationId },
    });
    if (!existing || existing.deletedAt) {
      throw new NotFoundException({
        code: "MESSAGE_NOT_FOUND",
        message: "Message not found.",
      });
    }
    if (existing.senderAccountId !== accountId) {
      throw new ForbiddenException({
        code: "NOT_SENDER",
        message: "Only the sender can edit this message.",
      });
    }

    const message = await this.prisma.chatMessage.update({
      where: { id: messageId },
      data: {
        body: encryptChatBody(text),
        editedAt: new Date(),
      },
      include: {
        sender: { include: { profile: true } },
        reactions: true,
        replyTo: {
          select: {
            id: true,
            body: true,
            senderAccountId: true,
            deletedAt: true,
          },
        },
      },
    });

    const payload = this.serializeMessage(message, accountId);
    this.realtime.emitToUsers(
      [conversation.riderAccountId, conversation.driverAccountId],
      RealtimeEvents.messageUpdated,
      payload,
    );
    return payload;
  }

  async deleteMessage(
    accountId: string,
    conversationId: string,
    messageId: string,
    scope: "everyone" | "sender",
  ) {
    const conversation = await this.requireConversation(conversationId);
    await this.assertConversationAccess(accountId, conversation);

    const existing = await this.prisma.chatMessage.findFirst({
      where: { id: messageId, conversationId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: "MESSAGE_NOT_FOUND",
        message: "Message not found.",
      });
    }
    if (scope === "everyone" && existing.senderAccountId !== accountId) {
      throw new ForbiddenException({
        code: "NOT_SENDER",
        message: "Only the sender can delete for everyone.",
      });
    }

    const message = await this.prisma.chatMessage.update({
      where: { id: messageId },
      data: {
        deletedAt: new Date(),
        deletedScope: scope,
        body: scope === "everyone" ? encryptChatBody("") : existing.body,
      },
      include: {
        sender: { include: { profile: true } },
        reactions: true,
      },
    });

    const payload = {
      id: message.id,
      conversationId,
      deletedAt: message.deletedAt?.toISOString() ?? null,
      deletedScope: message.deletedScope,
      senderAccountId: message.senderAccountId,
    };
    this.realtime.emitToUsers(
      [conversation.riderAccountId, conversation.driverAccountId],
      RealtimeEvents.messageDeleted,
      payload,
    );
    return payload;
  }

  async addReaction(
    accountId: string,
    conversationId: string,
    messageId: string,
    emoji: string,
  ) {
    const clean = emoji.trim().slice(0, 32);
    if (!clean) {
      throw new BadRequestException({
        code: "INVALID_REACTION",
        message: "Emoji is required.",
      });
    }
    const conversation = await this.requireConversation(conversationId);
    await this.assertConversationAccess(accountId, conversation);

    const message = await this.prisma.chatMessage.findFirst({
      where: { id: messageId, conversationId, deletedAt: null },
      select: { id: true },
    });
    if (!message) {
      throw new NotFoundException({
        code: "MESSAGE_NOT_FOUND",
        message: "Message not found.",
      });
    }

    const reaction = await this.prisma.messageReaction.upsert({
      where: {
        messageId_accountId_emoji: {
          messageId,
          accountId,
          emoji: clean,
        },
      },
      create: { messageId, accountId, emoji: clean },
      update: {},
    });

    const payload = {
      conversationId,
      messageId,
      accountId,
      emoji: reaction.emoji,
      action: "add" as const,
    };
    this.realtime.emitToUsers(
      [conversation.riderAccountId, conversation.driverAccountId],
      RealtimeEvents.messageReaction,
      payload,
    );
    return payload;
  }

  async removeReaction(
    accountId: string,
    conversationId: string,
    messageId: string,
    emoji: string,
  ) {
    const clean = emoji.trim().slice(0, 32);
    const conversation = await this.requireConversation(conversationId);
    await this.assertConversationAccess(accountId, conversation);

    await this.prisma.messageReaction.deleteMany({
      where: { messageId, accountId, emoji: clean },
    });

    const payload = {
      conversationId,
      messageId,
      accountId,
      emoji: clean,
      action: "remove" as const,
    };
    this.realtime.emitToUsers(
      [conversation.riderAccountId, conversation.driverAccountId],
      RealtimeEvents.messageReaction,
      payload,
    );
    return payload;
  }

  private async requireConversation(conversationId: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
    });
    if (!conversation) {
      throw new NotFoundException({
        code: "CONVERSATION_NOT_FOUND",
        message: "Conversation not found.",
      });
    }
    return conversation;
  }

  private serializeMessage(
    m: {
      id: string;
      body: string;
      createdAt: Date;
      senderAccountId: string;
      clientMessageId?: string | null;
      type?: string | null;
      replyToId?: string | null;
      editedAt?: Date | null;
      deletedAt?: Date | null;
      deletedScope?: string | null;
      seq?: bigint | null;
      metadata?: unknown;
      sender?: { profile?: { displayName?: string | null } | null } | null;
      reactions?: Array<{ emoji: string; accountId: string }>;
      replyTo?: {
        id: string;
        body: string;
        senderAccountId: string;
        deletedAt: Date | null;
      } | null;
    },
    accountId: string,
  ) {
    const deleted = Boolean(m.deletedAt);
    return {
      id: m.id,
      body: deleted ? "" : decryptChatBody(m.body),
      createdAt: m.createdAt.toISOString(),
      senderAccountId: m.senderAccountId,
      senderName: m.sender?.profile?.displayName ?? "Member",
      mine: m.senderAccountId === accountId,
      clientMessageId: m.clientMessageId ?? null,
      type: m.type ?? "text",
      replyToId: m.replyToId ?? null,
      replyTo: m.replyTo
        ? {
            id: m.replyTo.id,
            body: m.replyTo.deletedAt
              ? ""
              : decryptChatBody(m.replyTo.body),
            senderAccountId: m.replyTo.senderAccountId,
            deleted: Boolean(m.replyTo.deletedAt),
          }
        : null,
      editedAt: m.editedAt?.toISOString() ?? null,
      deletedAt: m.deletedAt?.toISOString() ?? null,
      deletedScope: m.deletedScope ?? null,
      seq: m.seq != null ? m.seq.toString() : null,
      reactions: (m.reactions ?? []).reduce<
        Record<string, { count: number; me: boolean }>
      >((acc, r) => {
        const cur = acc[r.emoji] ?? { count: 0, me: false };
        cur.count += 1;
        if (r.accountId === accountId) cur.me = true;
        acc[r.emoji] = cur;
        return acc;
      }, {}),
    };
  }

  async markRead(accountId: string, conversationId: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
    });
    if (!conversation) {
      throw new NotFoundException({
        code: "CONVERSATION_NOT_FOUND",
        message: "Conversation not found.",
      });
    }
    await this.assertConversationAccess(accountId, conversation);

    const now = new Date();
    const data =
      conversation.riderAccountId === accountId
        ? { riderLastReadAt: now }
        : { driverLastReadAt: now };
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data,
    });
    const payload = {
      conversationId,
      accountId,
      readAt: now.toISOString(),
    };
    this.realtime.emitToRoom(
      `conversation:${conversationId}`,
      RealtimeEvents.chatRead,
      payload,
    );
    return payload;
  }

  private async serializeConversation(id: string, accountId: string) {
    const c = await this.prisma.conversation.findUniqueOrThrow({
      where: { id },
      include: {
        rider: { include: { profile: true } },
        driver: { include: { profile: true } },
      },
    });
    const peer =
      c.riderAccountId === accountId
        ? c.driver.profile
        : c.rider.profile;
    return {
      id: c.id,
      rideRequestId: c.rideRequestId,
      peerName: peer?.displayName ?? "Member",
      peerAvatarUrl: peer?.avatarUrl ?? null,
    };
  }
}

function previewBody(stored: string) {
  try {
    return decryptChatBody(stored)
      .replace(/\[\[cc:(?:offer|accept):\d{1,6}\]\]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  } catch {
    return null;
  }
}
