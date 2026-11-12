import { Logger } from "@nestjs/common";
import type { GeocodingProvider } from "./geocoding-types";
import { NominatimProvider } from "./providers/nominatim.provider";
import { NullProvider } from "./providers/null.provider";
import { PhotonProvider } from "./providers/photon.provider";

const logger = new Logger("GeocodingProviderFactory");

/**
 * Selects the configured provider from environment variables. Never throws:
 * misconfiguration (unknown kind, missing/invalid base URL) falls back to
 * {@link NullProvider}, so a bad env value degrades to "manual pin only"
 * instead of failing API boot (see Docs/COMMUCIRCLE_MAP_ARCHITECTURE.md §M4).
 */
export function createGeocodingProvider(
  env: NodeJS.ProcessEnv = process.env,
): GeocodingProvider {
  const kind = (env.GEOCODING_PROVIDER ?? "none").trim().toLowerCase();
  const baseUrl = (env.GEOCODING_BASE_URL ?? "").trim();
  const timeoutMs = Number(env.GEOCODING_TIMEOUT_MS ?? 1500) || 1500;
  const userAgent = (env.GEOCODING_USER_AGENT ?? "CommuCircle/1.0 (+https://commucircle.com)").trim();

  if (kind === "none" || !baseUrl) return new NullProvider();

  try {
    // Throws on a malformed URL — caught below.
    new URL(baseUrl);
    switch (kind) {
      case "photon":
        return new PhotonProvider(baseUrl, timeoutMs, userAgent);
      case "nominatim":
        return new NominatimProvider(baseUrl, timeoutMs, userAgent);
      default:
        logger.warn(`Unknown GEOCODING_PROVIDER "${kind}"; geocoding disabled (manual pin only).`);
        return new NullProvider();
    }
  } catch {
    logger.warn(`Invalid GEOCODING_BASE_URL; geocoding disabled (manual pin only).`);
    return new NullProvider();
  }
}
