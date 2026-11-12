import { decodePolyline } from "@/features/map/polyline";

import { segmentEnds, storedJourney } from "./route-segment";
import type { DiscoveryMatch } from "./types";

export function decodeStoredPath(encoded: string | null | undefined) {
  if (!encoded) return null;
  try {
    const path = decodePolyline(encoded);
    return path.length >= 2 ? path : null;
  } catch {
    return null;
  }
}

/** Full saved line and the boarded portion. No new routing request. */
export function matchJourney(match: DiscoveryMatch) {
  return storedJourney({
    path: decodeStoredPath(match.routePreview.encodedPolyline),
    geometrySource: match.routePreview.geometrySource,
    ...segmentEnds(match),
  });
}
