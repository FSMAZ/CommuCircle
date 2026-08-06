import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { RideRequestStatus } from "@prisma/client";
import { assertRateLimit } from "../common/simple-rate-limit";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  private async requireAcceptedParticipant(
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
    if (req.status !== RideRequestStatus.accepted) {
      throw new ForbiddenException({
        code: "CHAT_LOCKED",
        message: "Chat unlocks after the seat request is accepted.",
      });
    }
    if (
      req.riderAccountId !== accountId &&
      req.driverAccountId !== accountId
    ) {
      throw new ForbiddenException({
        code: "NOT_PARTICIPANT",
        message: "You are not part of this conversation.",
      });
    }
    return req;
  }

  async getOrCreateForRequest(accountId: string, rideRequestId: string) {
    const req = await this.requireAcceptedParticipant(accountId, rideRequestId);
    let conversation = await this.prisma.conversation.findUnique({
      where: { rideRequestId },
    });
    if (!conversation) {
      conversation = await this.prisma.conversation.create({
        data: {
          rideRequestId,
          riderAccountId: req.riderAccountId,
          driverAccountId: req.driverAccountId,
        },
      });
    }
    return this.serializeConversation(conversation.id, accountId);
  }

  async listMessages(accountId: string, conversationId: string) {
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
    // Latest 200 messages, returned oldest→newest for the chat UI.
    const latest = await this.prisma.chatMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        sender: { include: { profile: true } },
      },
    });
    const messages = latest.slice().reverse();
    return {
      conversationId,
      items: messages.map((m) => ({
        id: m.id,
        body: m.body,
        createdAt: m.createdAt.toISOString(),
        senderAccountId: m.senderAccountId,
        senderName: m.sender.profile?.displayName ?? "Member",
        mine: m.senderAccountId === accountId,
      })),
    };
  }

  async sendMessage(
    accountId: string,
    conversationId: string,
    body: string,
  ) {
    const limit = assertRateLimit(`chat:${accountId}`, 40, 60_000);
    if (!limit.ok) {
      throw new BadRequestException({
        code: "RATE_LIMITED",
        message: `Slow down — try again in ${limit.retryAfterSec}s.`,
      });
    }
    const text = body.trim();
    if (!text || text.length > 2000) {
      throw new BadRequestException({
        code: "INVALID_MESSAGE",
        message: "Message must be 1–2000 characters.",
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
    await this.requireAcceptedParticipant(accountId, conversation.rideRequestId);

    const message = await this.prisma.chatMessage.create({
      data: {
        conversationId,
        senderAccountId: accountId,
        body: text,
      },
      include: { sender: { include: { profile: true } } },
    });
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    return {
      id: message.id,
      body: message.body,
      createdAt: message.createdAt.toISOString(),
      senderAccountId: message.senderAccountId,
      senderName: message.sender.profile?.displayName ?? "Member",
      mine: true,
      conversationId,
    };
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
