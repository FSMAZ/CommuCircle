import type { LatLng, MapPlace } from "./types";

const EARTH_M = 6_371_000;

export function haversineMeters(a: LatLng, b: LatLng): number {
  const rlat1 = (a.lat * Math.PI) / 180;
  const rlat2 = (b.lat * Math.PI) / 180;
  const dlat = ((b.lat - a.lat) * Math.PI) / 180;
  const dlng = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dlat / 2) ** 2 +
    Math.cos(rlat1) * Math.cos(rlat2) * Math.sin(dlng / 2) ** 2;
  return 2 * EARTH_M * Math.asin(Math.sqrt(h));
}

export function isNearDuplicate(
  candidate: LatLng,
  places: LatLng[],
  thresholdM: number,
): boolean {
  return places.some((p) => haversineMeters(candidate, p) < thresholdM);
}

/** Encode [lng,lat][] to Google/OSRM polyline precision 5. */
export function encodePolyline(
  coordinates: [number, number][],
  precision = 5,
): string {
  let lastLat = 0;
  let lastLng = 0;
  let result = "";
  const factor = 10 ** precision;

  const encodeSigned = (num: number) => {
    let value = num << 1;
    if (num < 0) value = ~value;
    let output = "";
    while (value >= 0x20) {
      output += String.fromCharCode((0x20 | (value & 0x1f)) + 63);
      value >>= 5;
    }
    output += String.fromCharCode(value + 63);
    return output;
  };

  for (const [lng, lat] of coordinates) {
    const ilat = Math.round(lat * factor);
    const ilng = Math.round(lng * factor);
    result += encodeSigned(ilat - lastLat);
    result += encodeSigned(ilng - lastLng);
    lastLat = ilat;
    lastLng = ilng;
  }
  return result;
}

export function placeKey(p: MapPlace) {
  return `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`;
}
