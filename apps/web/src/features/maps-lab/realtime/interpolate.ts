/** Smooth geospatial interpolation helpers for 60fps marker motion. */

export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

export function shortestAngleDelta(from: number, to: number) {
  let d = ((to - from + 540) % 360) - 180;
  return d;
}

export function lerpAngle(from: number, to: number, t: number) {
  return (from + shortestAngleDelta(from, to) * t + 360) % 360;
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
) {
  const R = 6_371_000;
  const rlat1 = (lat1 * Math.PI) / 180;
  const rlat2 = (lat2 * Math.PI) / 180;
  const dlat = ((lat2 - lat1) * Math.PI) / 180;
  const dlng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dlat / 2) ** 2 +
    Math.cos(rlat1) * Math.cos(rlat2) * Math.sin(dlng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function bearingDeg(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
) {
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x =
    Math.cos(φ1) * Math.sin(φ2) -
    Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/**
 * Interpolates toward a target over `durationMs` without jumping.
 * Caller drives via rAF and reads `sample(now)`.
 */
export function createMotionSmoother(durationMs = 900) {
  let from = { lat: 0, lng: 0, heading: 0 };
  let to = { lat: 0, lng: 0, heading: 0 };
  let start = 0;
  let primed = false;

  return {
    setTarget(lat: number, lng: number, heading?: number) {
      const now = performance.now();
      if (!primed) {
        from = { lat, lng, heading: heading ?? 0 };
        to = { ...from };
        primed = true;
        start = now;
        return;
      }
      const cur = this.sample(now);
      from = cur;
      const h =
        heading ??
        (haversineMeters(from.lat, from.lng, lat, lng) > 0.8
          ? bearingDeg(from.lat, from.lng, lat, lng)
          : from.heading);
      to = { lat, lng, heading: h };
      start = now;
    },
    sample(now = performance.now()) {
      if (!primed) return { lat: 0, lng: 0, heading: 0 };
      const t = Math.min(1, (now - start) / durationMs);
      const e = easeOutCubic(t);
      return {
        lat: lerp(from.lat, to.lat, e),
        lng: lerp(from.lng, to.lng, e),
        heading: lerpAngle(from.heading, to.heading, e),
      };
    },
  };
}
