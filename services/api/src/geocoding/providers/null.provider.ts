import type {
  GeocodeBias,
  GeocodeSuggestion,
  GeocodingProvider,
  ReverseGeocodeResult,
} from "../geocoding-types";

/**
 * Used when `GEOCODING_PROVIDER=none` (the default). No external network
 * calls are made at all; search relies solely on our verified catalogue and
 * the UI falls back to manual map-pin selection, per the M4 priority order.
 */
export class NullProvider implements GeocodingProvider {
  readonly name = "none";
  readonly supportsAutocomplete = false;

  async suggest(_query: string, _bias: GeocodeBias, _limit: number): Promise<GeocodeSuggestion[]> {
    return [];
  }

  async reverse(_lat: number, _lng: number): Promise<ReverseGeocodeResult | null> {
    return null;
  }

  async ping(): Promise<boolean> {
    return false;
  }
}
