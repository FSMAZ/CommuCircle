import { Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import Redis from "ioredis";

const ONLINE_TTL_SEC = 45;

/**
 * Distributed presence when REDIS_URL is set; otherwise in-memory Map (single node).
 */
@Injectable()
export class PresenceService implements OnModuleDestroy {
  private readonly log = new Logger(PresenceService.name);
  private redis: Redis | null = null;
  private readonly local = new Map<string, number>();

  constructor() {
    const url = process.env.REDIS_URL?.trim();
    if (url) {
      this.redis = new Redis(url, {
        maxRetriesPerRequest: 2,
        lazyConnect: true,
      });
      void this.redis.connect().catch((err) => {
        this.log.warn(`Presence Redis unavailable: ${String(err)}`);
        this.redis = null;
      });
    }
  }

  async onModuleDestroy() {
    await this.redis?.quit().catch(() => undefined);
  }

  private key(accountId: string) {
    return `cc:presence:${accountId}`;
  }

  async heartbeat(accountId: string): Promise<void> {
    const expires = Date.now() + ONLINE_TTL_SEC * 1000;
    if (this.redis) {
      await this.redis.set(this.key(accountId), "1", "EX", ONLINE_TTL_SEC);
      return;
    }
    this.local.set(accountId, expires);
  }

  async offline(accountId: string): Promise<void> {
    if (this.redis) {
      await this.redis.del(this.key(accountId));
      return;
    }
    this.local.delete(accountId);
  }

  async isOnline(accountId: string): Promise<boolean> {
    if (this.redis) {
      const v = await this.redis.get(this.key(accountId));
      return v === "1";
    }
    const exp = this.local.get(accountId);
    if (!exp) return false;
    if (exp < Date.now()) {
      this.local.delete(accountId);
      return false;
    }
    return true;
  }
}
