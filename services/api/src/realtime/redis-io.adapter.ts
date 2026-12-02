import { IoAdapter } from "@nestjs/platform-socket.io";
import { INestApplication, Logger } from "@nestjs/common";
import { createAdapter } from "@socket.io/redis-adapter";
import Redis from "ioredis";
import type { ServerOptions } from "socket.io";

/**
 * Optional distributed Socket.IO adapter.
 * Enabled when REDIS_URL is set; otherwise Nest uses the default in-memory adapter.
 */
export class RedisIoAdapter extends IoAdapter {
  private readonly log = new Logger(RedisIoAdapter.name);
  private adapterConstructor: ReturnType<typeof createAdapter> | null = null;

  constructor(private readonly app: INestApplication) {
    super(app);
  }

  async connectToRedis(redisUrl: string): Promise<void> {
    const pubClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
      lazyConnect: false,
    });
    const subClient = pubClient.duplicate();
    await Promise.all([
      new Promise<void>((resolve, reject) => {
        pubClient.once("ready", () => resolve());
        pubClient.once("error", reject);
      }),
      new Promise<void>((resolve, reject) => {
        subClient.once("ready", () => resolve());
        subClient.once("error", reject);
      }),
    ]).catch((err) => {
      this.log.error(`Redis adapter connect failed: ${String(err)}`);
      throw err;
    });
    this.adapterConstructor = createAdapter(pubClient, subClient);
    this.log.log("Socket.IO Redis adapter ready");
  }

  createIOServer(port: number, options?: ServerOptions) {
    const server = super.createIOServer(port, options);
    if (this.adapterConstructor) {
      server.adapter(this.adapterConstructor);
    }
    return server;
  }
}
