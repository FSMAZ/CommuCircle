import { isIP } from "node:net";
import type { Request } from "express";

/** Loopback / private / link-local hops: our own Next.js or nginx proxy. */
const PRIVATE_HOP =
  /^(?:::ffff:)?(?:127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|169\.254\.)|^::1$|^f[cd][0-9a-f]{2}:|^fe80:/i;

function isPrivateHop(addr: string): boolean {
  return PRIVATE_HOP.test(addr.trim());
}

function header(req: Request, name: string): string | null {
  const raw = req.headers[name];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/**
 * The real visitor IP for rate limits and session logs.
 *
 * Forwarding headers are only believed when the request reached us through a
 * private hop (the web app's /v1 proxy or a local reverse proxy). A request
 * straight from the internet can't spoof its way out of a rate limit.
 */
export function clientIp(req: Request): string {
  const remote = (req.socket?.remoteAddress ?? "").trim();
  if (remote && isPrivateHop(remote)) {
    // Only when the site really sits behind Cloudflare; otherwise anyone could
    // send this header through the proxy and pick their own "IP".
    if (process.env.TRUST_CLOUDFLARE === "true") {
      const cf = header(req, "cf-connecting-ip");
      if (cf && isIP(cf)) return cf;
    }
    const xff = header(req, "x-forwarded-for");
    if (xff) {
      // Walk from the nearest hop outwards; the first public address is the client.
      const hops = xff
        .split(",")
        .map((h) => h.trim())
        .filter((h) => isIP(h));
      for (let i = hops.length - 1; i >= 0; i -= 1) {
        if (!isPrivateHop(hops[i])) return hops[i];
      }
      if (hops[0]) return hops[0];
    }
    const real = header(req, "x-real-ip");
    if (real && isIP(real)) return real;
  }
  return remote || "unknown";
}
