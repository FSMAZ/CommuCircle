import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import { PrismaService } from "../prisma/prisma.service";
import { RealtimePublisher } from "../realtime/realtime.publisher";

@Injectable()
export class ConnectCallingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimePublisher,
  ) {}

  private livekitConfigured() {
    return Boolean(
      process.env.LIVEKIT_API_KEY?.trim() &&
        process.env.LIVEKIT_API_SECRET?.trim() &&
        process.env.LIVEKIT_URL?.trim(),
    );
  }

  private async assertConversationMember(
    accountId: string,
    conversationId: string,
  ) {
    const c = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
    });
    if (!c) {
      throw new NotFoundException({
        code: "CONVERSATION_NOT_FOUND",
        message: "Conversation not found.",
      });
    }
    if (c.riderAccountId !== accountId && c.driverAccountId !== accountId) {
      throw new ForbiddenException({
        code: "NOT_PARTICIPANT",
        message: "You are not part of this conversation.",
      });
    }
    return c;
  }

  async start(
    accountId: string,
    conversationId: string,
    kind: "voice" | "video",
  ) {
    const c = await this.assertConversationMember(accountId, conversationId);
    const peerId =
      c.riderAccountId === accountId ? c.driverAccountId : c.riderAccountId;
    const room = `cc-call-${randomUUID()}`;

    const call = await this.prisma.connectCall.create({
      data: {
        conversationId,
        createdByAccountId: accountId,
        kind,
        status: "ringing",
        livekitRoom: room,
        participants: {
          create: [
            { accountId, role: "caller", status: "joined", joinedAt: new Date() },
            { accountId: peerId, role: "callee", status: "invited" },
          ],
        },
      },
      include: { participants: true },
    });

    const media = this.buildMediaPayload(call.id, room, accountId);
    const payload = {
      callId: call.id,
      conversationId,
      kind,
      status: call.status,
      fromAccountId: accountId,
      livekit: media,
    };
    this.realtime.emitToUsers(
      [accountId, peerId],
      "call.incoming",
      payload,
    );
    return payload;
  }

  async accept(accountId: string, callId: string) {
    const call = await this.prisma.connectCall.findUnique({
      where: { id: callId },
      include: { participants: true },
    });
    if (!call) {
      throw new NotFoundException({
        code: "CALL_NOT_FOUND",
        message: "Call not found.",
      });
    }
    const part = call.participants.find((p) => p.accountId === accountId);
    if (!part) {
      throw new ForbiddenException({
        code: "NOT_PARTICIPANT",
        message: "Not a call participant.",
      });
    }
    if (call.status !== "ringing" && call.status !== "active") {
      throw new BadRequestException({
        code: "CALL_NOT_RINGING",
        message: "Call is not available to accept.",
      });
    }
    await this.prisma.$transaction([
      this.prisma.connectCall.update({
        where: { id: callId },
        data: { status: "active", startedAt: call.startedAt ?? new Date() },
      }),
      this.prisma.connectCallParticipant.update({
        where: { callId_accountId: { callId, accountId } },
        data: { status: "joined", joinedAt: new Date() },
      }),
    ]);
    const media = this.buildMediaPayload(
      callId,
      call.livekitRoom ?? `cc-call-${callId}`,
      accountId,
    );
    const payload = {
      callId,
      conversationId: call.conversationId,
      status: "active",
      livekit: media,
    };
    this.realtime.emitToUsers(
      call.participants.map((p) => p.accountId),
      "call.accepted",
      payload,
    );
    return payload;
  }

  async reject(accountId: string, callId: string) {
    return this.endCall(accountId, callId, "rejected");
  }

  async hangup(accountId: string, callId: string) {
    return this.endCall(accountId, callId, "ended");
  }

  async history(accountId: string, conversationId: string) {
    await this.assertConversationMember(accountId, conversationId);
    const items = await this.prisma.connectCall.findMany({
      where: { conversationId },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { participants: true },
    });
    return {
      items: items.map((c) => ({
        id: c.id,
        kind: c.kind,
        status: c.status,
        createdAt: c.createdAt.toISOString(),
        startedAt: c.startedAt?.toISOString() ?? null,
        endedAt: c.endedAt?.toISOString() ?? null,
        createdByAccountId: c.createdByAccountId,
      })),
    };
  }

  private async endCall(
    accountId: string,
    callId: string,
    status: "ended" | "rejected" | "missed",
  ) {
    const call = await this.prisma.connectCall.findUnique({
      where: { id: callId },
      include: { participants: true },
    });
    if (!call) {
      throw new NotFoundException({
        code: "CALL_NOT_FOUND",
        message: "Call not found.",
      });
    }
    if (!call.participants.some((p) => p.accountId === accountId)) {
      throw new ForbiddenException({
        code: "NOT_PARTICIPANT",
        message: "Not a call participant.",
      });
    }
    const finalStatus =
      status === "rejected"
        ? "rejected"
        : call.status === "ringing"
          ? "missed"
          : "ended";
    await this.prisma.connectCall.update({
      where: { id: callId },
      data: { status: finalStatus, endedAt: new Date() },
    });
    const payload = {
      callId,
      conversationId: call.conversationId,
      status: finalStatus,
    };
    this.realtime.emitToUsers(
      call.participants.map((p) => p.accountId),
      "call.ended",
      payload,
    );
    return payload;
  }

  private buildMediaPayload(callId: string, room: string, identity: string) {
    if (!this.livekitConfigured()) {
      return {
        configured: false as const,
        blocked: true as const,
        reason:
          "LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET not configured",
        room,
        callId,
        url: null,
        token: null,
      };
    }
    // Token minting requires livekit-server-sdk — install when credentials exist.
    return {
      configured: true as const,
      blocked: true as const,
      reason:
        "Install livekit-server-sdk and enable token mint (credentials present but SDK wiring pending review)",
      room,
      callId,
      url: process.env.LIVEKIT_URL ?? null,
      token: null,
      identity,
    };
  }
}
