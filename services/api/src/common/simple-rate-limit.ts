import { HttpException, HttpStatus } from "@nestjs/common";
import type { Response } from "express";

/** Tiny in-memory rate limiter for auth, upload, and chat bursts. */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function assertRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  // Keep memory bounded when many keys (IPs, accounts) pile up under attack.
  if (buckets.size > 20_000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    if (buckets.size > 50_000) buckets.clear();
  }
  const cur = buckets.get(key);
  if (!cur || cur.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  if (cur.count >= limit) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((cur.resetAt - now) / 1000)),
    };
  }
  cur.count += 1;
  return { ok: true };
}

export function enforceRateLimit(
  res: Response,
  key: string,
  limit: number,
  windowMs: number,
): void {
  const result = assertRateLimit(key, limit, windowMs);
  if (result.ok) return;
  res.setHeader("Retry-After", String(result.retryAfterSec));
  throw new HttpException(
    {
      code: "RATE_LIMITED",
      message: `Too many attempts. Try again in ${result.retryAfterSec}s.`,
    },
    HttpStatus.TOO_MANY_REQUESTS,
  );
}
