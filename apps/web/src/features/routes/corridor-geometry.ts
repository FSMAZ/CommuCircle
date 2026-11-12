export type GeoPoint = { lat: number; lng: number };

function haversineKm(a: GeoPoint, b: GeoPoint) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export function projectOnSegment(point: GeoPoint, start: GeoPoint, end: GeoPoint) {
  const dx = end.lng - start.lng;
  const dy = end.lat - start.lat;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-12) {
    return { t: 0, closest: start, offsetKm: haversineKm(point, start) };
  }
  const t = Math.max(0, Math.min(1, ((point.lng - start.lng) * dx + (point.lat - start.lat) * dy) / len2));
  const closest = { lat: start.lat + t * dy, lng: start.lng + t * dx };
  return { t, closest, offsetKm: haversineKm(point, closest) };
}

/**
 * Progress along a road polyline, not the straight line between the ends.
 * `t` is 0 at the first point and 1 at the last. `offsetKm` is the distance
 * from the place to the nearest point on that road.
 */
export function projectOntoPath(point: GeoPoint, path: readonly GeoPoint[]) {
  if (path.length === 0) return { t: 0, offsetKm: 0 };
  if (path.length === 1) return { t: 0, offsetKm: haversineKm(point, path[0]!) };

  const lengths: number[] = [];
  let total = 0;
  for (let i = 1; i < path.length; i += 1) {
    const length = haversineKm(path[i - 1]!, path[i]!);
    lengths.push(length);
    total += length;
  }
  if (total < 1e-6) return { t: 0, offsetKm: haversineKm(point, path[0]!) };

  let bestOffset = Infinity;
  let bestT = 0;
  let travelled = 0;
  for (let i = 1; i < path.length; i += 1) {
    const segment = lengths[i - 1]!;
    const projected = projectOnSegment(point, path[i - 1]!, path[i]!);
    if (projected.offsetKm < bestOffset) {
      bestOffset = projected.offsetKm;
      bestT = (travelled + projected.t * segment) / total;
    }
    travelled += segment;
  }
  return { t: bestT, offsetKm: bestOffset };
}
