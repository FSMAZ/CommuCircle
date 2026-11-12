import { MinInterval } from "../geocode-cache";
import type {
  GeocodeBias,
  GeocodeSuggestion,
  GeocodingProvider,
  ReverseGeocodeResult,
} from "../geocoding-types";
import { GeocodingProviderError } from "../geocoding-types";
import { fetchJson, pingOrigin } from "./http";

type NominatimResult = {
  place_id?: number;
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
};

const PUBLIC_NOMINATIM_HOSTS = new Set([
  "nominatim.openstreetmap.org",
]);

function toSuggestion(r: NominatimResult): GeocodeSuggestion | null {
  const lat = Number(r.lat);
  const lng = Number(r.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    id: `nominatim:${r.place_id ?? `${lat},${lng}`}`,
    name: r.name ?? r.display_name.split(",")[0]!.trim(),
    address: r.display_name,
    lat,
    lng,
  };
}

/**
 * Nominatim (GPL-2.0). It is a geocoder, not a typeahead index, and its own
 * public `nominatim.openstreetmap.org` usage policy explicitly forbids
 * autocomplete ("must not implement such a service on the client side") and
 * caps the WHOLE APPLICATION at 1 req/s — see
 * Docs/MAP_PROVIDER_TECHNICAL_COMPARISON.md §§3, 5 ("Why Photon over
 * Nominatim"). `supportsAutocomplete` is therefore always false, including
 * for a self-hosted instance — use {@link PhotonProvider} for
 * search-as-you-type. This provider only ever backs reverse geocoding
 * (describing a manually dropped map pin). The public host also floors the
 * throttle at 1000ms no matter what is configured.
 */
export class NominatimProvider implements GeocodingProvider {
  readonly name = "nominatim";
  readonly supportsAutocomplete = false;
  private readonly throttle: MinInterval;

  constructor(
    private readonly baseUrl: string,
    private readonly timeoutMs: number,
    private readonly userAgent: string,
    minIntervalMs = 1000,
  ) {
    const isPublicHost = PUBLIC_NOMINATIM_HOSTS.has(new URL(baseUrl).host);
    this.throttle = new MinInterval(isPublicHost ? Math.max(1000, minIntervalMs) : minIntervalMs);
  }

  async suggest(query: string, bias: GeocodeBias, limit: number): Promise<GeocodeSuggestion[]> {
    if (!this.supportsAutocomplete) {
      throw new GeocodingProviderError(
        "This Nominatim endpoint does not permit search-as-you-type (usage policy)",
        "unsupported",
      );
    }
    const url = new URL("/search", this.baseUrl);
    url.searchParams.set("q", query);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", String(limit));
    url.searchParams.set("bounded", "1");
    url.searchParams.set(
      "viewbox",
      `${bias.west},${bias.north},${bias.east},${bias.south}`,
    );
    const data = await this.throttle.run(() =>
      fetchJson(url.toString(), {
        timeoutMs: this.timeoutMs,
        headers: { "User-Agent": this.userAgent },
      }),
    );
    return (data as NominatimResult[])
      .map(toSuggestion)
      .filter((s): s is GeocodeSuggestion => s !== null);
  }

  async reverse(lat: number, lng: number): Promise<ReverseGeocodeResult | null> {
    const url = new URL("/reverse", this.baseUrl);
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lon", String(lng));
    url.searchParams.set("format", "jsonv2");
    const data = await this.throttle.run(() =>
      fetchJson(url.toString(), {
        timeoutMs: this.timeoutMs,
        headers: { "User-Agent": this.userAgent },
      }),
    );
    const result = data as NominatimResult | { error: string };
    if (!("lat" in result)) return null;
    const suggestion = toSuggestion(result);
    if (!suggestion) return null;
    return { address: suggestion.address, lat: suggestion.lat, lng: suggestion.lng };
  }

  ping(): Promise<boolean> {
    return pingOrigin(this.baseUrl, this.timeoutMs, this.userAgent);
  }
}
