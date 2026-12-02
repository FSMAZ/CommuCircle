import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import {
  RealtimeEvents,
  RealtimePublisher,
} from "../realtime/realtime.publisher";
import { encryptChatBody } from "../common/chat-crypto";

@Injectable()
export class ConnectCollabService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimePublisher,
  ) {}

  private async requireMember(accountId: string, conversationId: string) {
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
        message: "Not a participant.",
      });
    }
    return c;
  }

  async createPoll(
    accountId: string,
    conversationId: string,
    input: {
      question: string;
      options: string[];
      allowMultiple?: boolean;
      anonymous?: boolean;
      closesAt?: string;
    },
  ) {
    const c = await this.requireMember(accountId, conversationId);
    const question = input.question?.trim();
    const options = (input.options ?? [])
      .map((o) => o.trim())
      .filter(Boolean)
      .slice(0, 8);
    if (!question || options.length < 2) {
      throw new BadRequestException({
        code: "INVALID_POLL",
        message: "Question and at least 2 options required.",
      });
    }
    const poll = await this.prisma.$transaction(async (tx) => {
      const bumped = await tx.conversation.update({
        where: { id: conversationId },
        data: { messageSeq: { increment: 1 } },
        select: { messageSeq: true },
      });
      const msg = await tx.chatMessage.create({
        data: {
          conversationId,
          senderAccountId: accountId,
          body: encryptChatBody(`Poll: ${question}`),
          type: "poll",
          seq: bumped.messageSeq,
        },
      });
      return tx.connectPoll.create({
        data: {
          conversationId,
          createdByAccountId: accountId,
          messageId: msg.id,
          question,
          allowMultiple: Boolean(input.allowMultiple),
          anonymous: Boolean(input.anonymous),
          closesAt: input.closesAt ? new Date(input.closesAt) : null,
          options: {
            create: options.map((label, i) => ({ label, sortOrder: i })),
          },
        },
        include: { options: true, votes: true },
      });
    });
    const payload = this.serializePoll(poll, accountId);
    this.realtime.emitToUsers(
      [c.riderAccountId, c.driverAccountId],
      RealtimeEvents.messageCreated,
      {
        id: poll.messageId,
        conversationId,
        type: "poll",
        body: `Poll: ${question}`,
        metadata: { poll: payload },
        senderAccountId: accountId,
        createdAt: new Date().toISOString(),
      },
    );
    return payload;
  }

  async vote(
    accountId: string,
    pollId: string,
    optionIds: string[],
  ) {
    const poll = await this.prisma.connectPoll.findUnique({
      where: { id: pollId },
      include: { options: true, votes: true },
    });
    if (!poll) {
      throw new NotFoundException({
        code: "POLL_NOT_FOUND",
        message: "Poll not found.",
      });
    }
    await this.requireMember(accountId, poll.conversationId);
    if (poll.closedAt || (poll.closesAt && poll.closesAt < new Date())) {
      throw new BadRequestException({
        code: "POLL_CLOSED",
        message: "Poll is closed.",
      });
    }
    const valid = new Set(poll.options.map((o) => o.id));
    const picks = [...new Set(optionIds)].filter((id) => valid.has(id));
    if (!picks.length) {
      throw new BadRequestException({
        code: "INVALID_VOTE",
        message: "Pick a valid option.",
      });
    }
    if (!poll.allowMultiple && picks.length > 1) {
      throw new BadRequestException({
        code: "SINGLE_CHOICE",
        message: "Only one option allowed.",
      });
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.connectPollVote.deleteMany({
        where: { pollId, accountId },
      });
      await tx.connectPollVote.createMany({
        data: picks.map((optionId) => ({ pollId, optionId, accountId })),
      });
    });
    const fresh = await this.prisma.connectPoll.findUniqueOrThrow({
      where: { id: pollId },
      include: { options: true, votes: true },
    });
    const payload = this.serializePoll(fresh, accountId);
    const c = await this.prisma.conversation.findUniqueOrThrow({
      where: { id: poll.conversationId },
    });
    this.realtime.emitToUsers(
      [c.riderAccountId, c.driverAccountId],
      "poll.updated",
      payload,
    );
    return payload;
  }

  async closePoll(accountId: string, pollId: string) {
    const poll = await this.prisma.connectPoll.findUnique({
      where: { id: pollId },
    });
    if (!poll || poll.createdByAccountId !== accountId) {
      throw new ForbiddenException({
        code: "NOT_OWNER",
        message: "Only the creator can close the poll.",
      });
    }
    await this.prisma.connectPoll.update({
      where: { id: pollId },
      data: { closedAt: new Date() },
    });
    return { ok: true, pollId };
  }

  async createTask(
    accountId: string,
    conversationId: string,
    input: {
      title: string;
      description?: string;
      assigneeAccountId?: string;
      priority?: string;
      dueAt?: string;
    },
  ) {
    const c = await this.requireMember(accountId, conversationId);
    const title = input.title?.trim();
    if (!title) {
      throw new BadRequestException({
        code: "INVALID_TASK",
        message: "Title required.",
      });
    }
    const task = await this.prisma.connectTask.create({
      data: {
        conversationId,
        createdByAccountId: accountId,
        assigneeAccountId: input.assigneeAccountId || null,
        title,
        description: input.description?.trim() || null,
        priority: input.priority || "normal",
        dueAt: input.dueAt ? new Date(input.dueAt) : null,
      },
    });
    this.realtime.emitToUsers(
      [c.riderAccountId, c.driverAccountId],
      "task.updated",
      this.serializeTask(task),
    );
    return this.serializeTask(task);
  }

  async updateTaskStatus(
    accountId: string,
    taskId: string,
    status: "pending" | "in_progress" | "completed",
  ) {
    const task = await this.prisma.connectTask.findUnique({
      where: { id: taskId },
    });
    if (!task) {
      throw new NotFoundException({
        code: "TASK_NOT_FOUND",
        message: "Task not found.",
      });
    }
    const c = await this.requireMember(accountId, task.conversationId);
    const updated = await this.prisma.connectTask.update({
      where: { id: taskId },
      data: {
        status,
        completedAt: status === "completed" ? new Date() : null,
      },
    });
    this.realtime.emitToUsers(
      [c.riderAccountId, c.driverAccountId],
      "task.updated",
      this.serializeTask(updated),
    );
    return this.serializeTask(updated);
  }

  async listTasks(accountId: string, conversationId: string) {
    await this.requireMember(accountId, conversationId);
    const items = await this.prisma.connectTask.findMany({
      where: { conversationId },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return { items: items.map((t) => this.serializeTask(t)) };
  }

  async startLocationShare(
    accountId: string,
    conversationId: string,
    input: {
      lat: number;
      lng: number;
      accuracyM?: number;
      durationSec?: number;
    },
  ) {
    const c = await this.requireMember(accountId, conversationId);
    if (
      typeof input.lat !== "number" ||
      typeof input.lng !== "number" ||
      Math.abs(input.lat) > 90 ||
      Math.abs(input.lng) > 180
    ) {
      throw new BadRequestException({
        code: "INVALID_COORDS",
        message: "Invalid coordinates.",
      });
    }
    const duration = Math.min(
      Math.max(input.durationSec ?? 900, 60),
      4 * 3600,
    );
    const expiresAt = new Date(Date.now() + duration * 1000);
    const share = await this.prisma.connectLocationShare.create({
      data: {
        conversationId,
        sharerAccountId: accountId,
        lat: input.lat,
        lng: input.lng,
        accuracyM: input.accuracyM ?? null,
        expiresAt,
      },
    });
    const payload = this.serializeLocation(share);
    this.realtime.emitToUsers(
      [c.riderAccountId, c.driverAccountId],
      "location.share",
      payload,
    );
    return payload;
  }

  async updateLocationShare(
    accountId: string,
    shareId: string,
    input: { lat: number; lng: number; accuracyM?: number },
  ) {
    const share = await this.prisma.connectLocationShare.findUnique({
      where: { id: shareId },
    });
    if (!share || share.sharerAccountId !== accountId) {
      throw new ForbiddenException({
        code: "NOT_SHARER",
        message: "Only the sharer can update.",
      });
    }
    if (share.stoppedAt || share.expiresAt < new Date()) {
      throw new BadRequestException({
        code: "SHARE_EXPIRED",
        message: "Location share expired or stopped.",
      });
    }
    const updated = await this.prisma.connectLocationShare.update({
      where: { id: shareId },
      data: {
        lat: input.lat,
        lng: input.lng,
        accuracyM: input.accuracyM ?? null,
      },
    });
    const c = await this.prisma.conversation.findUniqueOrThrow({
      where: { id: share.conversationId },
    });
    const payload = this.serializeLocation(updated);
    this.realtime.emitToUsers(
      [c.riderAccountId, c.driverAccountId],
      "location.share",
      payload,
    );
    return payload;
  }

  async stopLocationShare(accountId: string, shareId: string) {
    const share = await this.prisma.connectLocationShare.findUnique({
      where: { id: shareId },
    });
    if (!share || share.sharerAccountId !== accountId) {
      throw new ForbiddenException({
        code: "NOT_SHARER",
        message: "Only the sharer can stop.",
      });
    }
    const updated = await this.prisma.connectLocationShare.update({
      where: { id: shareId },
      data: { stoppedAt: new Date() },
    });
    const c = await this.prisma.conversation.findUniqueOrThrow({
      where: { id: share.conversationId },
    });
    const payload = this.serializeLocation(updated);
    this.realtime.emitToUsers(
      [c.riderAccountId, c.driverAccountId],
      "location.share",
      payload,
    );
    return payload;
  }

  async getActiveLocation(accountId: string, conversationId: string) {
    await this.requireMember(accountId, conversationId);
    const now = new Date();
    const items = await this.prisma.connectLocationShare.findMany({
      where: {
        conversationId,
        stoppedAt: null,
        expiresAt: { gt: now },
      },
      orderBy: { updatedAt: "desc" },
    });
    return { items: items.map((s) => this.serializeLocation(s)) };
  }

  private serializePoll(
    poll: {
      id: string;
      conversationId: string;
      question: string;
      allowMultiple: boolean;
      anonymous: boolean;
      closesAt: Date | null;
      closedAt: Date | null;
      options: Array<{ id: string; label: string }>;
      votes: Array<{ optionId: string; accountId: string }>;
    },
    viewerId: string,
  ) {
    const counts: Record<string, number> = {};
    for (const o of poll.options) counts[o.id] = 0;
    for (const v of poll.votes) counts[v.optionId] = (counts[v.optionId] ?? 0) + 1;
    return {
      id: poll.id,
      conversationId: poll.conversationId,
      question: poll.question,
      allowMultiple: poll.allowMultiple,
      anonymous: poll.anonymous,
      closesAt: poll.closesAt?.toISOString() ?? null,
      closedAt: poll.closedAt?.toISOString() ?? null,
      options: poll.options.map((o) => ({
        id: o.id,
        label: o.label,
        votes: counts[o.id] ?? 0,
        me: poll.votes.some(
          (v) => v.optionId === o.id && v.accountId === viewerId,
        ),
      })),
      totalVotes: poll.votes.length,
    };
  }

  private serializeTask(task: {
    id: string;
    conversationId: string;
    title: string;
    description: string | null;
    priority: string;
    status: string;
    assigneeAccountId: string | null;
    dueAt: Date | null;
    completedAt: Date | null;
    createdAt: Date;
  }) {
    return {
      id: task.id,
      conversationId: task.conversationId,
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: task.status,
      assigneeAccountId: task.assigneeAccountId,
      dueAt: task.dueAt?.toISOString() ?? null,
      completedAt: task.completedAt?.toISOString() ?? null,
      createdAt: task.createdAt.toISOString(),
    };
  }

  private serializeLocation(share: {
    id: string;
    conversationId: string;
    sharerAccountId: string;
    lat: number;
    lng: number;
    accuracyM: number | null;
    expiresAt: Date;
    stoppedAt: Date | null;
    updatedAt: Date;
  }) {
    return {
      id: share.id,
      conversationId: share.conversationId,
      sharerAccountId: share.sharerAccountId,
      lat: share.lat,
      lng: share.lng,
      accuracyM: share.accuracyM,
      expiresAt: share.expiresAt.toISOString(),
      stoppedAt: share.stoppedAt?.toISOString() ?? null,
      updatedAt: share.updatedAt.toISOString(),
      active: !share.stoppedAt && share.expiresAt > new Date(),
    };
  }
}
