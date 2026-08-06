const EARTH_RADIUS_M = 6_371_000;
/** Average walking speed used for ETA estimates (~5 km/h). */
const WALK_SPEED_M_PER_MIN = 80;

export function haversineMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function walkMinutesFromMeters(meters: number) {
  return Math.max(1, Math.round(meters / WALK_SPEED_M_PER_MIN));
}

export function overlapsText(a?: string | null, b?: string | null) {
  if (!a || !b) return false;
  const x = a.toLowerCase().trim();
  const y = b.toLowerCase().trim();
  if (!x || !y) return false;
  return x.includes(y) || y.includes(x) || x.split(/\s+/)[0] === y.split(/\s+/)[0];
}
