/**
 * Encoded Polyline Algorithm Format (precision 5), compatible with Google's
 * `geometry.encoding` and with OSRM's `geometries=polyline` output.
 * Provider-independent so stored `encodedPolyline` values keep working
 * whichever renderer draws them.
 */

import type { LatLng } from "./types";

const FACTOR = 1e5;

function encodeSigned(value: number): string {
  let v = value < 0 ? ~(value << 1) : value << 1;
  let out = "";
  while (v >= 0x20) {
    out += String.fromCharCode((0x20 | (v & 0x1f)) + 63);
    v >>= 5;
  }
  out += String.fromCharCode(v + 63);
  return out;
}

export function encodePolyline(points: readonly LatLng[]): string {
  let prevLat = 0;
  let prevLng = 0;
  let out = "";
  for (const p of points) {
    const lat = Math.round(p.lat * FACTOR);
    const lng = Math.round(p.lng * FACTOR);
    out += encodeSigned(lat - prevLat) + encodeSigned(lng - prevLng);
    prevLat = lat;
    prevLng = lng;
  }
  return out;
}

/** Throws on malformed input (callers fall back to straight lines). */
export function decodePolyline(encoded: string): LatLng[] {
  const points: LatLng[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  function next(): number {
    let result = 0;
    let shift = 0;
    let byte: number;
    do {
      if (index >= encoded.length) {
        throw new Error("Malformed encoded polyline");
      }
      byte = encoded.charCodeAt(index++) - 63;
      if (byte < 0) throw new Error("Malformed encoded polyline");
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    return result & 1 ? ~(result >> 1) : result >> 1;
  }

  while (index < encoded.length) {
    lat += next();
    lng += next();
    points.push({ lat: lat / FACTOR, lng: lng / FACTOR });
  }
  return points;
}

/**
 * Prefer a stored road polyline. A missing or broken encoding falls back to
 * the waypoint list, which the map draws dashed.
 */
export function resolveRoutePath(
  encoded: string | null | undefined,
  fallback: readonly LatLng[],
): { path: LatLng[]; road: boolean } {
  if (encoded) {
    try {
      const path = decodePolyline(encoded);
      if (path.length >= 2) return { path, road: true };
    } catch {
      // Malformed stored geometry still has to draw something.
    }
  }
  return { path: fallback.slice(), road: false };
}
