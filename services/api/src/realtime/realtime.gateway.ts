import { JwtService } from "@nestjs/jwt";
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { BlocksService } from "../blocks/blocks.service";
import { getLaunchStateForAccount } from "../common/launch-context";
import {
  extractBearerToken,
  validateAccessToken,
  type SessionUser,
} from "../common/session-auth";
import { PrismaService } from "../prisma/prisma.service";
import { RealtimePublisher } from "./realtime.publisher";
import { authorizeRealtimeChannelJoin } from "./ws-channel-auth";

@WebSocketGateway({
  namespace: "/realtime",
  cors: { origin: true, credentials: true },
})
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    private readonly publisher: RealtimePublisher,
    private readonly blocks: BlocksService,
  ) {}

  afterInit(server: Server) {
    this.publisher.attach(server);
  }

  async handleConnection(client: Socket) {
    try {
      const user = await this.authenticate(client);
      client.data.user = user;
      client.data.launched = await this.resolveLaunched(user.accountId);
      await client.join(`user:${user.accountId}`);
    } catch {
      client.disconnect(true);
    }
  }

  @SubscribeMessage("subscribe")
  async handleSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { channel?: string; id?: string },
  ) {
    const user = client.data.user as SessionUser | undefined;
    if (!user || !body?.channel || !body?.id) {
      return { ok: false, code: "INVALID_SUBSCRIBE" };
    }

    const launched =
      typeof client.data.launched === "boolean"
        ? client.data.launched
        : await this.resolveLaunched(user.accountId);

    const result = await authorizeRealtimeChannelJoin(
      this.prisma,
      this.blocks,
      {
        accountId: user.accountId,
        channel: body.channel,
        id: body.id,
        launched,
      },
    );
    if (!result.ok) {
      return { ok: false, code: result.code };
    }

    const room = `${body.channel}:${body.id}`;
    await client.join(room);
    return { ok: true, room };
  }

  @SubscribeMessage("unsubscribe")
  async handleUnsubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { channel?: string; id?: string },
  ) {
    if (!body?.channel || !body?.id) {
      return { ok: false };
    }
    await client.leave(`${body.channel}:${body.id}`);
    return { ok: true };
  }

  private async authenticate(client: Socket): Promise<SessionUser> {
    const raw =
      (client.handshake.auth?.token as string | undefined) ??
      extractBearerToken(
        typeof client.handshake.headers.authorization === "string"
          ? client.handshake.headers.authorization
          : undefined,
      );
    if (!raw) {
      throw new Error("missing token");
    }
    return validateAccessToken(this.jwt, this.prisma, raw);
  }

  private async resolveLaunched(accountId: string): Promise<boolean> {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      select: { id: true, role: true, email: true },
    });
    return getLaunchStateForAccount(account).launched;
  }
}
