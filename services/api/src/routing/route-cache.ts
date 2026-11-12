import { RoutingProviderError } from "./routing-types";

type Entry<V> = { value: V; expiresAt: number };

/** In-process TTL cache. One API instance. Keys are hashes, not raw coordinates. */
export class TtlCache<V> {
  private readonly store = new Map<string, Entry<V>>();

  constructor(
    private readonly ttlMs: number,
    private readonly maxEntries = 1000,
  ) {}

  get(key: string): V | undefined {
    const hit = this.store.get(key);
    if (!hit) return undefined;
    if (hit.expiresAt <= Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    return hit.value;
  }

  set(key: string, value: V): void {
    if (this.store.size >= this.maxEntries && !this.store.has(key)) {
      const oldest = this.store.keys().next().value;
      if (oldest !== undefined) this.store.delete(oldest);
    }
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }
}

/** At least `minIntervalMs` between the start of one upstream call and the next. */
export class MinInterval {
  private nextSlotAt = 0;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly minIntervalMs: number) {}

  run<T>(fn: () => Promise<T>): Promise<T> {
    const result = this.queue.then(async () => {
      const wait = Math.max(0, this.nextSlotAt - Date.now());
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      this.nextSlotAt = Date.now() + this.minIntervalMs;
      return fn();
    });
    this.queue = result.catch(() => undefined);
    return result;
  }
}

/** After `threshold` failures, skip the engine for `cooldownMs`. */
export class CircuitBreaker {
  private failures = 0;
  private openUntil = 0;

  constructor(
    private readonly threshold = 3,
    private readonly cooldownMs = 30_000,
  ) {}

  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (Date.now() < this.openUntil) {
      throw new RoutingProviderError("Routing circuit is open", "circuit");
    }
    try {
      const value = await fn();
      this.failures = 0;
      return value;
    } catch (error) {
      this.failures += 1;
      if (this.failures >= this.threshold) {
        this.openUntil = Date.now() + this.cooldownMs;
        this.failures = 0;
      }
      throw error;
    }
  }
}
