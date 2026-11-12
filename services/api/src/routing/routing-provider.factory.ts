import { Logger } from "@nestjs/common";
import { NullRoutingProvider } from "./providers/null.provider";
import { OsrmProvider } from "./providers/osrm.provider";
import type { RoutingProvider } from "./routing-types";

const logger = new Logger("RoutingProviderFactory");

/**
 * The Project OSRM demo is non-commercial and capped at about 1 request
 * per second. It is never a CommuCircle routing backend.
 */
const BLOCKED_HOSTS = new Set(["router.project-osrm.org"]);

export function createRoutingProvider(env: NodeJS.ProcessEnv = process.env): RoutingProvider {
  const kind = (env.ROUTING_PROVIDER ?? "none").trim().toLowerCase();
  const baseUrl = (env.ROUTING_BASE_URL ?? "").trim();
  const timeoutMs = Number(env.ROUTING_TIMEOUT_MS ?? 2000) || 2000;
  const userAgent = (env.ROUTING_USER_AGENT ?? "CommuCircle/1.0 (+https://commucircle.com)").trim();
  const dataVersion = (env.ROUTING_DATA_VERSION ?? "").trim() || null;

  if (kind === "none" || kind === "" || !baseUrl) return new NullRoutingProvider();

  if (kind !== "osrm") {
    logger.warn(`Unknown ROUTING_PROVIDER "${kind}"; road routing disabled.`);
    return new NullRoutingProvider();
  }

  try {
    const host = new URL(baseUrl).host;
    if (BLOCKED_HOSTS.has(host)) {
      logger.warn(
        "router.project-osrm.org is not a production routing backend. Road routing disabled.",
      );
      return new NullRoutingProvider();
    }
    return new OsrmProvider(baseUrl, timeoutMs, userAgent, dataVersion);
  } catch {
    logger.warn("Invalid ROUTING_BASE_URL; road routing disabled.");
    return new NullRoutingProvider();
  }
}
