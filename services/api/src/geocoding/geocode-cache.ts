import { GeocodingProviderError } from "./geocoding-types";

/**
 * Tiny in-memory TTL cache and a per-key minimum-interval throttle, both
 * pure/dependency-free so they are trivially unit-testable (mirrors
 * `common/simple-rate-limit.ts`). One process only — fine for a single API
 * instance; a shared cache is not required for M4's traffic.
 */

type Entry<V> = { value: V; expiresAt: number };

export class TtlCache<V> {
  private readonly store = new Map<string, Entry<V>>();

  constructor(
    private readonly ttlMs: number,
    private readonly maxEntries = 500,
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
      // Evict the oldest insertion (Map preserves insertion order).
      const oldest = this.store.keys().next().value;
      if (oldest !== undefined) this.store.delete(oldest);
    }
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }

  async getOrSet(key: string, load: () => Promise<V>): Promise<V> {
    const cached = this.get(key);
    if (cached !== undefined) return cached;
    const value = await load();
    this.set(key, value);
    return value;
  }

  get size() {
    return this.store.size;
  }
}

/**
 * Serialises calls so at least `minIntervalMs` passes between the *start* of
 * one upstream request and the next, queuing the rest. Used to respect a
 * provider's whole-app rate budget (e.g. Nominatim's 1 req/s) regardless of
 * how many members search concurrently.
 */
export class MinInterval {
  private nextSlotAt = 0;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly minIntervalMs: number) {}

  run<T>(fn: () => Promise<T>): Promise<T> {
    const result = this.queue.then(async () => {
      const wait = Math.max(0, this.nextSlotAt - Date.now());
      if (wait > 0) await sleep(wait);
      this.nextSlotAt = Date.now() + this.minIntervalMs;
      return fn();
    });
    // Keep the chain alive even if this call rejects.
    this.queue = result.catch(() => undefined);
    return result;
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * After `threshold` consecutive upstream failures, skip the provider for
 * `cooldownMs` so a dead geocoder cannot add its timeout to every search.
 * A later success closes it. Cached results are still served.
 */
export class CircuitBreaker {
  private failures = 0;
  private openUntil = 0;

  constructor(
    private readonly threshold = 3,
    private readonly cooldownMs = 30_000,
  ) {}

  get isOpen() {
    return Date.now() < this.openUntil;
  }

  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.isOpen) {
      throw new GeocodingProviderError("Geocoding provider circuit is open", "circuit");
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
