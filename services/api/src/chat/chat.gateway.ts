import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { ChatService } from "./chat.service";

@WebSocketGateway({
  cors: {
    origin: (
      process.env.CORS_ORIGINS ??
      "http://localhost:3000,http://localhost:3002"
    )
      .split(",")
      .map((o) => o.trim()),
    credentials: true,
  },
  namespace: "/chat",
})
export class ChatGateway {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly chat: ChatService) {}

  @SubscribeMessage("join")
  handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { conversationId: string },
  ) {
    if (body?.conversationId) {
      void client.join(`conv:${body.conversationId}`);
    }
    return { ok: true };
  }

  @SubscribeMessage("message")
  async handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    body: { conversationId: string; accountId: string; text: string },
  ) {
    if (!body?.conversationId || !body?.accountId || !body?.text) {
      return { ok: false };
    }
    try {
      const msg = await this.chat.sendMessage(
        body.accountId,
        body.conversationId,
        body.text,
      );
      this.server.to(`conv:${body.conversationId}`).emit("message", msg);
      return { ok: true, message: msg };
    } catch {
      return { ok: false };
    }
  }
}
