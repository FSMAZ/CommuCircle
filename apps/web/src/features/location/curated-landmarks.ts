import { foldPlaceQuery } from "./location-core";
import type { PlaceSuggestion } from "./types";

/**
 * Commute landmarks the area catalogue misses. Coordinates are the published
 * pin for Prestige Trade Centre on Shaheed-e-Millat, PECHS.
 */
const CURATED_LANDMARKS: PlaceSuggestion[] = [
  {
    id: "catalog:khi-prestige-trade-centre",
    label: "Prestige Trade Centre",
    lat: 24.883777,
    lng: 67.057611,
    source: "catalog",
    subtitle: "PECHS, Karachi",
  },
];

export function searchCuratedLandmarks(
  query: string,
  limit = 8,
): PlaceSuggestion[] {
  const q = foldPlaceQuery(query);
  if (q.length < 2) return [];
  const tokens = q.split(" ").filter((token) => token.length >= 3);
  return CURATED_LANDMARKS.filter((place) => {
    const name = foldPlaceQuery(`${place.label} ${place.subtitle ?? ""}`);
    if (name.includes(q)) return true;
    return tokens.length > 0 && tokens.every((token) => name.includes(token));
  }).slice(0, limit);
}
