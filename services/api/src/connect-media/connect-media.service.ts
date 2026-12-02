import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { extname } from "path";
import { PrismaService } from "../prisma/prisma.service";
import {
  RealtimeEvents,
  RealtimePublisher,
} from "../realtime/realtime.publisher";
import { decryptChatBody, encryptChatBody } from "../common/chat-crypto";
import { storeConnectMediaBlob } from "./object-storage";

const MAX_BYTES = 25 * 1024 * 1024;

const ALLOWED = new Map<string, { type: string; ext: string }>([
  ["image/jpeg", { type: "image", ext: ".jpg" }],
  ["image/png", { type: "image", ext: ".png" }],
  ["image/webp", { type: "image", ext: ".webp" }],
  ["image/gif", { type: "image", ext: ".gif" }],
  ["video/mp4", { type: "video", ext: ".mp4" }],
  ["audio/mpeg", { type: "voice", ext: ".mp3" }],
  ["audio/webm", { type: "voice", ext: ".webm" }],
  ["audio/ogg", { type: "voice", ext: ".ogg" }],
  ["application/pdf", { type: "file", ext: ".pdf" }],
  ["application/octet-stream", { type: "file", ext: ".bin" }],
]);

@Injectable()
export class ConnectMediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimePublisher,
  ) {}

  async uploadAndSend(
    accountId: string,
    conversationId: string,
    file: Express.Multer.File,
    meta: {
      clientEncrypted?: boolean;
      encScheme?: string;
      clientMessageId?: string;
      caption?: string;
    },
  ) {
    if (!file?.buffer?.length && !file?.path) {
      throw new BadRequestException({
        code: "FILE_REQUIRED",
        message: "Attachment file is required.",
      });
    }
    const buf =
      file.buffer ??
      // disk storage fallback
      (await import("fs")).readFileSync(file.path);

    if (buf.length > MAX_BYTES) {
      throw new BadRequestException({
        code: "FILE_TOO_LARGE",
        message: "Max attachment size is 25MB.",
      });
    }

    const mime = (file.mimetype || "application/octet-stream").toLowerCase();
    const allowed = ALLOWED.get(mime);
    if (!allowed) {
      throw new BadRequestException({
        code: "INVALID_MIME",
        message: "Unsupported attachment type.",
      });
    }
    if (meta.clientEncrypted && mime !== "application/octet-stream") {
      // Prefer opaque ciphertext MIME when client-encrypted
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

    const nameExt = extname(file.originalname || "").toLowerCase();
    const stored = await storeConnectMediaBlob(buf, {
      mimeType: mime,
      extHint: allowed.ext || nameExt || ".bin",
    });

    const caption = (meta.caption || "").trim().slice(0, 500);
    const clientMessageId = meta.clientMessageId?.trim() || undefined;

    if (clientMessageId) {
      const existing = await this.prisma.chatMessage.findFirst({
        where: { conversationId, senderAccountId: accountId, clientMessageId },
        include: { attachments: true, sender: { include: { profile: true } } },
      });
      if (existing) {
        return this.serializeAttachmentMessage(existing, accountId);
      }
    }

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
          body: encryptChatBody(caption || `[${allowed.type}]`),
          clientMessageId: clientMessageId ?? null,
          type: allowed.type,
          seq: bumped.messageSeq,
          metadata: {
            mimeType: mime,
            clientEncrypted: Boolean(meta.clientEncrypted),
            encScheme: meta.encScheme ?? null,
          },
        },
      });
      await tx.chatAttachment.create({
        data: {
          messageId: msg.id,
          conversationId,
          uploaderAccountId: accountId,
          storage: stored.storage,
          objectKey: stored.objectKey,
          mimeType: mime,
          byteSize: stored.byteSize,
          contentSha256: stored.contentSha256,
          clientEncrypted: Boolean(meta.clientEncrypted),
          encScheme: meta.encScheme ?? null,
          originalName: file.originalname?.slice(0, 200) || null,
        },
      });
      return tx.chatMessage.findUniqueOrThrow({
        where: { id: msg.id },
        include: {
          attachments: true,
          sender: { include: { profile: true } },
        },
      });
    });

    const payload = this.serializeAttachmentMessage(message, accountId);
    this.realtime.emitToUsers(
      [conversation.riderAccountId, conversation.driverAccountId],
      RealtimeEvents.messageCreated,
      payload,
    );
    return payload;
  }

  async listMedia(accountId: string, conversationId: string) {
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
    const items = await this.prisma.chatAttachment.findMany({
      where: { conversationId },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return {
      items: items.map((a) => ({
        id: a.id,
        messageId: a.messageId,
        mimeType: a.mimeType,
        byteSize: a.byteSize,
        clientEncrypted: a.clientEncrypted,
        encScheme: a.encScheme,
        storage: a.storage,
        objectKey: a.objectKey,
        contentSha256: a.contentSha256,
        createdAt: a.createdAt.toISOString(),
        downloadPath:
          a.storage === "local" ? `/uploads/${a.objectKey}` : null,
      })),
    };
  }

  private serializeAttachmentMessage(
    m: {
      id: string;
      body: string;
      createdAt: Date;
      senderAccountId: string;
      type: string;
      clientMessageId: string | null;
      seq: bigint | null;
      metadata: unknown;
      sender?: { profile?: { displayName?: string | null } | null } | null;
      attachments: Array<{
        id: string;
        objectKey: string;
        mimeType: string;
        byteSize: number;
        clientEncrypted: boolean;
        storage: string;
        contentSha256: string | null;
      }>;
    },
    accountId: string,
  ) {
    return {
      id: m.id,
      body: decryptChatBody(m.body),
      createdAt: m.createdAt.toISOString(),
      senderAccountId: m.senderAccountId,
      senderName: m.sender?.profile?.displayName ?? "Member",
      mine: m.senderAccountId === accountId,
      type: m.type,
      clientMessageId: m.clientMessageId,
      seq: m.seq != null ? m.seq.toString() : null,
      metadata: m.metadata,
      attachments: m.attachments.map((a) => ({
        id: a.id,
        mimeType: a.mimeType,
        byteSize: a.byteSize,
        clientEncrypted: a.clientEncrypted,
        storage: a.storage,
        objectKey: a.objectKey,
        contentSha256: a.contentSha256,
        downloadPath:
          a.storage === "local" ? `/uploads/${a.objectKey}` : null,
      })),
    };
  }
}
