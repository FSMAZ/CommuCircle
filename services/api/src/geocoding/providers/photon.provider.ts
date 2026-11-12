import { MinInterval } from "../geocode-cache";
import type {
  GeocodeBias,
  GeocodeSuggestion,
  GeocodingProvider,
  ReverseGeocodeResult,
} from "../geocoding-types";
import { fetchJson, pingOrigin } from "./http";

type PhotonFeature = {
  properties: {
    osm_id?: number | string;
    osm_type?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    city?: string;
    state?: string;
    country?: string;
  };
  geometry: { coordinates: [number, number] }; // [lon, lat]
};

type PhotonResponse = { features?: PhotonFeature[] };

function formatAddress(p: PhotonFeature["properties"]): string {
  const parts = [
    [p.housenumber, p.street].filter(Boolean).join(" "),
    p.district,
    p.city,
    p.state,
    p.country,
  ].filter((part): part is string => Boolean(part && part.trim()));
  return [...new Set(parts)].join(", ");
}

const ARABIC_SCRIPT = /[\u0600-\u06FF]/;
const PUBLIC_PHOTON_HOSTS = new Set(["photon.komoot.io"]);

function toSuggestion(f: PhotonFeature): GeocodeSuggestion | null {
  const [lng, lat] = f.geometry?.coordinates ?? [];
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  if (lat === 0 && lng === 0) return null;
  const name = f.properties.name ?? (formatAddress(f.properties) || "Unnamed place");
  return {
    id: `photon:${f.properties.osm_type ?? "x"}:${f.properties.osm_id ?? `${lat},${lng}`}`,
    name,
    address: formatAddress(f.properties) || name,
    lat,
    lng,
  };
}

function insideBias(lat: number, lng: number, bias: GeocodeBias): boolean {
  return lat >= bias.south && lat <= bias.north && lng >= bias.west && lng <= bias.east;
}

/**
 * Photon (Apache-2.0) — built for search-as-you-type, so it is the only
 * provider allowed to back autocomplete (see
 * Docs/MAP_PROVIDER_TECHNICAL_COMPARISON.md §5). Self-host for production;
 * the public photon.komoot.io demo is development/pilot use only, per its
 * README ("reasonable limits", no guarantees) — set GEOCODING_BASE_URL to a
 * self-hosted instance before relying on this in production.
 */
export class PhotonProvider implements GeocodingProvider {
  readonly name = "photon";
  readonly supportsAutocomplete = true;
  private readonly throttle: MinInterval;

  constructor(
    private readonly baseUrl: string,
    private readonly timeoutMs: number,
    private readonly userAgent: string,
    minIntervalMs = 100,
  ) {
    const host = new URL(baseUrl).host;
    // The public demo asks for "reasonable" volume. Self-hosted instances
    // keep the short interval; the public host is floored at 250 ms.
    const interval = PUBLIC_PHOTON_HOSTS.has(host)
      ? Math.max(250, minIntervalMs)
      : minIntervalMs;
    this.throttle = new MinInterval(interval);
  }

  async suggest(query: string, bias: GeocodeBias, limit: number): Promise<GeocodeSuggestion[]> {
    const url = new URL("/api", this.baseUrl);
    url.searchParams.set("q", query);
    url.searchParams.set("limit", String(limit));
    // English labels for Latin queries. Urdu (and other Arabic-script)
    // queries keep Photon's default name so the local label can come back.
    if (!ARABIC_SCRIPT.test(query)) url.searchParams.set("lang", "en");
    url.searchParams.set("lat", String(bias.lat));
    url.searchParams.set("lon", String(bias.lng));
    url.searchParams.set(
      "bbox",
      `${bias.west},${bias.south},${bias.east},${bias.north}`,
    );
    const data = await this.throttle.run(() =>
      fetchJson(url.toString(), {
        timeoutMs: this.timeoutMs,
        headers: { "User-Agent": this.userAgent },
      }),
    );
    const features = (data as PhotonResponse).features ?? [];
    return features
      .map(toSuggestion)
      .filter((s): s is GeocodeSuggestion => s !== null)
      .filter((s) => insideBias(s.lat, s.lng, bias));
  }

  async reverse(lat: number, lng: number): Promise<ReverseGeocodeResult | null> {
    const url = new URL("/reverse", this.baseUrl);
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lon", String(lng));
    const data = await this.throttle.run(() =>
      fetchJson(url.toString(), {
        timeoutMs: this.timeoutMs,
        headers: { "User-Agent": this.userAgent },
      }),
    );
    const feature = (data as PhotonResponse).features?.[0];
    if (!feature) return null;
    const suggestion = toSuggestion(feature);
    if (!suggestion) return null;
    return { address: suggestion.address, lat: suggestion.lat, lng: suggestion.lng };
  }

  ping(): Promise<boolean> {
    return pingOrigin(this.baseUrl, this.timeoutMs, this.userAgent);
  }
}
