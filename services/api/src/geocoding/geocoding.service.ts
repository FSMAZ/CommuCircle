import { BadRequestException, Inject, Injectable, Logger } from "@nestjs/common";
import { haversineMeters } from "../discovery/geo";
import { CITY_BOUNDS, isValidLatLng } from "../places/place-text";
import { PLACE_DATA_ATTRIBUTION, PlacesService } from "../places/places.service";
import { GEOCODING_PROVIDER } from "./geocoding.constants";
import { CircuitBreaker, TtlCache } from "./geocode-cache";
import {
  GeocodingProviderError,
  type GeocodeBias,
  type GeocodeSuggestion,
  type GeocodingProvider,
  type ReverseGeocodeResult,
} from "./geocoding-types";

export function geocodingComponentStatus(
  providerName: string,
  reachable: boolean,
): "disabled" | "ok" | "unavailable" {
  if (providerName === "none") return "disabled";
  return reachable ? "ok" : "unavailable";
}

export const DEFAULT_CITY = "karachi";
export const DEFAULT_SEARCH_LIMIT = 8;
/** Suppress a geocoder hit this close to another hit with an overlapping name. */
export const DEDUPE_RADIUS_M = 120;
/** Always treated as a duplicate regardless of name, same physical spot. */
const DEDUPE_EXACT_RADIUS_M = 40;
/**
 * A verified place this close to a dropped pin describes it ("Near X").
 * Matches the architecture: nearest catalogue place within 300 m.
 */
export const REVERSE_CATALOG_RADIUS_M = 300;
/** Ignore a provider reverse hit farther than this from the pin. */
const FAR_REVERSE_M = 2_000;
/** Used when the selected city has no envelope of its own yet (only Karachi does). */
const PAKISTAN_BOUNDS = { south: 23.5, west: 60.8, north: 37.3, east: 77.9 };
const ARABIC_SCRIPT = /[\u0600-\u06FF]/;
const OSM_FALLBACK_ATTRIBUTION = "Additional results © OpenStreetMap contributors.";

export type GeocodeResultItem = {
  source: "catalog" | "geocoder";
  placeId: string | null;
  name: string;
  address: string;
  lat: number;
  lng: number;
  category: string | null;
};

export type GeocodeSearchResponse = {
  items: GeocodeResultItem[];
  providerUsed: string;
  /** True when the external provider errored and results are catalogue-only. */
  providerDegraded: boolean;
  /** ODbL / CC0 notice when the rows include catalogue or OSM-backed hits. */
  attribution: string | null;
};

export type ReverseGeocodeResponse = {
  source: "catalog" | "geocoder" | "none";
  address: string | null;
  lat: number;
  lng: number;
};

export function buildBias(cityId: string): GeocodeBias {
  // Unknown cities must not be silently clipped to Karachi.
  const b = CITY_BOUNDS[cityId] ?? PAKISTAN_BOUNDS;
  return {
    lat: (b.south + b.north) / 2,
    lng: (b.west + b.east) / 2,
    south: b.south,
    west: b.west,
    north: b.north,
    east: b.east,
  };
}

function insideBias(point: { lat: number; lng: number }, bias: GeocodeBias): boolean {
  return (
    isValidLatLng(point.lat, point.lng) &&
    point.lat >= bias.south &&
    point.lat <= bias.north &&
    point.lng >= bias.west &&
    point.lng <= bias.east
  );
}

/** Substring overlap only. The matching engine's first-word rule is too coarse here. */
function namesOverlap(a: string, b: string): boolean {
  const x = a.toLowerCase().trim();
  const y = b.toLowerCase().trim();
  if (x.length < 3 || y.length < 3) return false;
  return x.includes(y) || y.includes(x);
}

function attributionFor(catalogCount: number, geocoderCount: number): string | null {
  const parts: string[] = [];
  if (catalogCount > 0) parts.push(PLACE_DATA_ATTRIBUTION);
  if (geocoderCount > 0) parts.push(OSM_FALLBACK_ATTRIBUTION);
  return parts.length ? parts.join(" ") : null;
}

/** No coordinates or raw error text — only the failure kind. */
function describeError(error: unknown): string {
  if (error instanceof GeocodingProviderError) return error.cause;
  return error instanceof Error ? error.constructor.name : "unknown";
}

@Injectable()
export class GeocodingService {
  private readonly logger = new Logger(GeocodingService.name);
  private readonly searchCache: TtlCache<GeocodeSuggestion[]>;
  private readonly reverseCache: TtlCache<ReverseGeocodeResult | null>;
  private readonly circuit = new CircuitBreaker();
  private pingAt = 0;
  private pingOk = false;

  constructor(
    private readonly places: PlacesService,
    @Inject(GEOCODING_PROVIDER) private readonly provider: GeocodingProvider,
  ) {
    const ttlMs = Number(process.env.GEOCODING_CACHE_TTL_MS ?? 24 * 60 * 60_000) || 24 * 60 * 60_000;
    this.searchCache = new TtlCache(ttlMs);
    this.reverseCache = new TtlCache(ttlMs, 2000);
  }

  /** Disabled is the normal default. A down host does not mark the API down. */
  async health(): Promise<"disabled" | "ok" | "unavailable"> {
    if (this.provider.name === "none") return geocodingComponentStatus("none", false);
    if (Date.now() - this.pingAt < 30_000) {
      return geocodingComponentStatus(this.provider.name, this.pingOk);
    }
    this.pingOk = await this.provider.ping();
    this.pingAt = Date.now();
    return geocodingComponentStatus(this.provider.name, this.pingOk);
  }

  async search(options: {
    q: string;
    near?: { lat: number; lng: number; radiusM: number };
    city?: string;
    limit?: number;
  }): Promise<GeocodeSearchResponse> {
    const query = options.q.trim();
    const city = options.city ?? DEFAULT_CITY;
    const limit = options.limit ?? DEFAULT_SEARCH_LIMIT;
    if (!query) {
      return {
        items: [],
        providerUsed: this.provider.name,
        providerDegraded: false,
        attribution: null,
      };
    }

    const catalog = await this.places.search({
      q: query,
      city,
      nearLat: options.near?.lat,
      nearLng: options.near?.lng,
      radiusM: options.near?.radiusM,
      limit,
    });
    const preferUrdu = ARABIC_SCRIPT.test(query);
    const catalogItems: GeocodeResultItem[] = catalog.items.map((p) => {
      const at = p.pickup ?? { lat: p.lat, lng: p.lng };
      const displayName = preferUrdu && p.nameUr ? p.nameUr : p.name;
      const base = p.area ? `${displayName}, ${p.area}` : displayName;
      return {
        source: "catalog" as const,
        placeId: p.id,
        name: displayName,
        address: p.pickup?.note ? `${base} · ${p.pickup.note}` : base,
        lat: at.lat,
        lng: at.lng,
        category: p.category,
      };
    });

    const remaining = Math.max(0, limit - catalogItems.length);
    let providerDegraded = false;
    let geocoderItems: GeocodeResultItem[] = [];

    if (remaining > 0 && this.provider.supportsAutocomplete) {
      try {
        const bias = buildBias(city);
        const cacheKey = `${this.provider.name}|${city}|${query.toLowerCase()}`;
        const suggestions = await this.searchCache.getOrSet(cacheKey, async () => {
          const raw = await this.circuit.run(() =>
            this.provider.suggest(query, bias, remaining + 5),
          );
          return raw.filter((s) => insideBias(s, bias));
        });
        const accepted: GeocodeSuggestion[] = [];
        for (const suggestion of suggestions) {
          if (this.samePhysicalPlace(suggestion, catalogItems)) continue;
          if (accepted.some((kept) => this.samePhysicalPlace(suggestion, [kept]))) continue;
          accepted.push(suggestion);
          if (accepted.length >= remaining) break;
        }
        geocoderItems = accepted.map((s) => ({
          source: "geocoder" as const,
          placeId: null,
          name: s.name,
          address: s.address,
          lat: s.lat,
          lng: s.lng,
          category: null,
        }));
      } catch (error) {
        providerDegraded = true;
        this.logger.warn(
          `Geocoding provider "${this.provider.name}" search failed (${describeError(error)})`,
        );
      }
    }

    return {
      items: [...catalogItems, ...geocoderItems],
      providerUsed: this.provider.name,
      providerDegraded,
      attribution: attributionFor(catalogItems.length, geocoderItems.length),
    };
  }

  async reverse(lat: number, lng: number, city = DEFAULT_CITY): Promise<ReverseGeocodeResponse> {
    if (!isValidLatLng(lat, lng)) {
      throw new BadRequestException({
        code: "INVALID_COORDINATES",
        message: "That point isn’t a valid location.",
      });
    }

    const near = await this.places.search({
      nearLat: lat,
      nearLng: lng,
      radiusM: REVERSE_CATALOG_RADIUS_M,
      city,
      limit: 1,
    });
    const closest = near.items[0];
    if (closest) {
      const label = closest.area ? `${closest.name}, ${closest.area}` : closest.name;
      const prefix = closest.distanceMeters !== null && closest.distanceMeters > 20 ? "Near " : "";
      return { source: "catalog", address: `${prefix}${label}`, lat, lng };
    }

    try {
      const cacheKey = `${this.provider.name}|${lat.toFixed(5)},${lng.toFixed(5)}`;
      const result = await this.reverseCache.getOrSet(cacheKey, () =>
        this.circuit.run(() => this.provider.reverse(lat, lng)),
      );
      if (!result || !isValidLatLng(result.lat, result.lng)) {
        return { source: "none", address: null, lat, lng };
      }
      if (haversineMeters({ lat, lng }, result) > FAR_REVERSE_M) {
        return { source: "none", address: null, lat, lng };
      }
      return { source: "geocoder", address: result.address, lat, lng };
    } catch (error) {
      this.logger.warn(
        `Geocoding provider "${this.provider.name}" reverse lookup failed (${describeError(error)})`,
      );
      return { source: "none", address: null, lat, lng };
    }
  }

  private samePhysicalPlace(
    suggestion: { lat: number; lng: number; name: string },
    others: Array<{ lat: number; lng: number; name: string }>,
  ): boolean {
    return others.some((other) => {
      const distance = haversineMeters(other, suggestion);
      if (distance <= DEDUPE_EXACT_RADIUS_M) return true;
      return distance <= DEDUPE_RADIUS_M && namesOverlap(other.name, suggestion.name);
    });
  }
}
