/**
 * Provider-neutral geocoding contracts. No provider (Photon/Nominatim) type
 * leaks past this file — callers only see {@link GeocodeSuggestion} /
 * {@link ReverseGeocodeResult}.
 */

export type GeocodeBias = {
  lat: number;
  lng: number;
  /** Degrees, roughly a city envelope (see place-text.ts CITY_BOUNDS). */
  south: number;
  west: number;
  north: number;
  east: number;
};

export type GeocodeSuggestion = {
  /** Stable only for the lifetime of one response; never persisted. */
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
};

export type ReverseGeocodeResult = {
  address: string;
  lat: number;
  lng: number;
};

export class GeocodingProviderError extends Error {
  constructor(
    message: string,
    readonly cause: "timeout" | "http" | "network" | "unsupported" | "circuit",
  ) {
    super(message);
    this.name = "GeocodingProviderError";
  }
}

/**
 * A text/coordinate geocoding backend. Implementations must never throw for
 * "no results" (return an empty array / null) — only for real failures
 * (timeout, network, non-2xx, or an operation the provider's usage policy
 * forbids), which {@link GeocodingService} turns into graceful fallbacks.
 */
export interface GeocodingProvider {
  readonly name: string;
  /** False when policy forbids search-as-you-type (e.g. public Nominatim). */
  readonly supportsAutocomplete: boolean;

  suggest(query: string, bias: GeocodeBias, limit: number): Promise<GeocodeSuggestion[]>;
  reverse(lat: number, lng: number): Promise<ReverseGeocodeResult | null>;
  /** Host reachable. Must not send a member's coordinates or log a URL. */
  ping(): Promise<boolean>;
}
