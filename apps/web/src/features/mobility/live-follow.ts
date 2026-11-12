/**
 * Turns a phone's latest GPS fix into what the model is allowed to do.
 * The model goes to a new place only when this fix has actually moved.
 * A parked fix, a jittery fix, or an old fix leaves the model where it was.
 * Nothing here invents the next position.
 */

export const LIVE_HOLD_METRES = 6;

export type DeviceFix = {
  lat: number;
  lng: number;
  /** Epoch milliseconds from the phone, not from a route timetable. */
  recordedAt: number;
  heading?: number | null;
  /** Reported GPS accuracy in metres. A vague fix is not allowed to drag the model. */
  accuracy?: number | null;
};

export type LiveMotion = {
  lat: number;
  lng: number;
  heading: number;
  speed: number;
  status: "active" | "stopped";
};

function headingOf(value: number | null | undefined, fallback = 0): number {
  if (value == null || !Number.isFinite(value)) return fallback;
  return ((value % 360) + 360) % 360;
}

function metres(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const lat = ((a.lat + b.lat) / 2) * (Math.PI / 180);
  const dy = (b.lat - a.lat) * 110_540;
  const dx = (b.lng - a.lng) * 111_320 * Math.cos(lat);
  return Math.hypot(dx, dy);
}

function bearing(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function followLiveFix(previous: DeviceFix | null, fix: DeviceFix): LiveMotion {
  const parked = {
    lat: previous?.lat ?? fix.lat,
    lng: previous?.lng ?? fix.lng,
    heading: headingOf(previous?.heading ?? fix.heading),
    speed: 0,
    status: "stopped" as const,
  };
  if (!previous) {
    return { ...parked, lat: fix.lat, lng: fix.lng, heading: headingOf(fix.heading) };
  }
  if (fix.recordedAt <= previous.recordedAt) return parked;

  const moved = metres(previous, fix);
  const seconds = (fix.recordedAt - previous.recordedAt) / 1000;
  const speed = seconds > 0 ? moved / seconds : 0;
  const hold = Math.max(LIVE_HOLD_METRES, (fix.accuracy ?? 0) * 0.5);
  if (moved <= hold || speed < 0.5) return parked;

  return {
    lat: fix.lat,
    lng: fix.lng,
    heading: headingOf(fix.heading, bearing(previous, fix)),
    speed,
    status: "active",
  };
}

/** The shape `TripLiveService` already sends on `location.updated`. */
export function fixFromLivePayload(payload: {
  coordinate: { lat: number; lng: number } | null;
  heading?: number | null;
  recordedAt?: string | null;
  accuracy?: number | null;
}): DeviceFix | null {
  if (!payload.coordinate || !payload.recordedAt) return null;
  const recordedAt = Date.parse(payload.recordedAt);
  if (!Number.isFinite(recordedAt)) return null;
  if (!Number.isFinite(payload.coordinate.lat) || !Number.isFinite(payload.coordinate.lng)) return null;
  return {
    lat: payload.coordinate.lat,
    lng: payload.coordinate.lng,
    recordedAt,
    heading: payload.heading,
    accuracy: payload.accuracy,
  };
}

/** Remember the place the model actually accepted, so GPS wobble cannot walk it away. */
export function commitLiveFix(previous: DeviceFix | null, fix: DeviceFix): {
  motion: LiveMotion;
  committed: DeviceFix;
} {
  const motion = followLiveFix(previous, fix);
  return {
    motion,
    committed: {
      ...fix,
      lat: motion.lat,
      lng: motion.lng,
      heading: motion.heading,
    },
  };
}
