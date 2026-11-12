import { GeocodingProviderError } from "../geocoding-types";

/** Shared fetch-with-timeout for provider implementations. */
export async function fetchJson(
  url: string,
  options: { timeoutMs: number; headers?: Record<string, string> },
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: options.headers,
    });
    if (!response.ok) {
      throw new GeocodingProviderError(
        `HTTP ${response.status} from ${new URL(url).host}`,
        "http",
      );
    }
    return await response.json();
  } catch (error) {
    if (error instanceof GeocodingProviderError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new GeocodingProviderError(
        `Timed out after ${options.timeoutMs}ms`,
        "timeout",
      );
    }
    // Do not attach error.message: fetch errors often embed the full URL,
    // which would put the searched place or pin coordinates into logs.
    throw new GeocodingProviderError("Network error", "network");
  } finally {
    clearTimeout(timer);
  }
}

/** True when the geocoder host answers. No query and no coordinates. */
export async function pingOrigin(
  baseUrl: string,
  timeoutMs: number,
  userAgent: string,
): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(baseUrl, {
      method: "GET",
      signal: controller.signal,
      headers: { "User-Agent": userAgent },
    });
    return response.status < 500;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
