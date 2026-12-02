/** A route someone can open without an account. Coordinates are the source of truth. */

export type SharedRoutePoint = {
  label: string;
  lat: number;
  lng: number;
};

export type SharedRoute = {
  start: SharedRoutePoint;
  end: SharedRoutePoint;
  stops: SharedRoutePoint[];
  polyline: string | null;
};

const MAX_STOPS = 20;
const MAX_LABEL = 48;
/** Keep share links short for WhatsApp / SMS; road geometry is fetched on open. */
const MAX_SHARE_URL = 1800;
const MAX_POLYLINE = 12000;

function roundCoord(value: number): number {
  return Math.round(value * 1e5) / 1e5;
}

function cleanLabel(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const text = value
    .replace(/[\u0000-\u001f\u007f<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_LABEL);
  return text || fallback;
}

function isCoord(lat: unknown, lng: unknown): lat is number {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function pointFromTuple(value: unknown, fallback: string): SharedRoutePoint | null {
  if (!Array.isArray(value) || value.length < 3) return null;
  const lat = value[1];
  const lng = value[2];
  if (!isCoord(lat, lng)) return null;
  return { label: cleanLabel(value[0], fallback), lat, lng };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(token: string): Uint8Array | null {
  const padded = token.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  try {
    const binary = atob(padded + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

type CompactRoute = {
  s: [string, number, number];
  e: [string, number, number];
  w: Array<[string, number, number]>;
  p: string | null;
};

export function encodeSharedRoute(route: SharedRoute): string {
  const compact: CompactRoute = {
    s: [route.start.label, roundCoord(route.start.lat), roundCoord(route.start.lng)],
    e: [route.end.label, roundCoord(route.end.lat), roundCoord(route.end.lng)],
    w: route.stops.slice(0, MAX_STOPS).map((stop) => [
      stop.label,
      roundCoord(stop.lat),
      roundCoord(stop.lng),
    ]),
    p: route.polyline && route.polyline.length <= MAX_POLYLINE ? route.polyline : null,
  };
  return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(compact)));
}

export function decodeSharedRoute(token: string): SharedRoute | null {
  if (!token || token.length > 16000) return null;
  const bytes = base64UrlToBytes(token);
  if (!bytes) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const body = parsed as { s?: unknown; e?: unknown; w?: unknown; p?: unknown };
  const start = pointFromTuple(body.s, "Start");
  const end = pointFromTuple(body.e, "Destination");
  if (!start || !end) return null;
  const stops: SharedRoutePoint[] = [];
  if (Array.isArray(body.w)) {
    for (const item of body.w.slice(0, MAX_STOPS)) {
      const stop = pointFromTuple(item, `Stop ${stops.length + 1}`);
      if (stop) stops.push(stop);
    }
  }
  const polyline =
    typeof body.p === "string" && body.p.length > 0 && body.p.length <= MAX_POLYLINE
      ? body.p
      : null;
  return { start, end, stops, polyline };
}

/**
 * CommuCircle share page URL.
 * Never embeds the road polyline — chat apps truncate long links and break the
 * token. The share page rebuilds the road line from start/stops/end on open.
 */
export function buildCommuCircleShareUrl(origin: string, route: SharedRoute): string {
  const base = origin.replace(/\/$/, "");
  const compact: SharedRoute = {
    start: {
      label: cleanLabel(route.start.label, "Start"),
      lat: route.start.lat,
      lng: route.start.lng,
    },
    end: {
      label: cleanLabel(route.end.label, "Destination"),
      lat: route.end.lat,
      lng: route.end.lng,
    },
    stops: route.stops.slice(0, MAX_STOPS).map((stop, i) => ({
      label: cleanLabel(stop.label, `Stop ${i + 1}`),
      lat: stop.lat,
      lng: stop.lng,
    })),
    polyline: null,
  };
  let href = `${base}/share/route?d=${encodeSharedRoute(compact)}`;
  // If labels are still too long for chat apps, keep coords and shorten labels further.
  if (href.length > MAX_SHARE_URL) {
    const tighter: SharedRoute = {
      start: { ...compact.start, label: compact.start.label.slice(0, 24) || "Start" },
      end: { ...compact.end, label: compact.end.label.slice(0, 24) || "Destination" },
      stops: compact.stops.map((s, i) => ({
        ...s,
        label: s.label.slice(0, 20) || `Stop ${i + 1}`,
      })),
      polyline: null,
    };
    href = `${base}/share/route?d=${encodeSharedRoute(tighter)}`;
  }
  return href;
}

/**
 * Official Google Maps directions URL.
 * Google accepts at most 9 intermediate stops on this link; extra stops stay on the CommuCircle page.
 */
export function googleMapsDirectionsUrl(route: SharedRoute): string {
  const params = new URLSearchParams({
    api: "1",
    origin: `${route.start.lat},${route.start.lng}`,
    destination: `${route.end.lat},${route.end.lng}`,
    travelmode: "driving",
  });
  const via = route.stops
    .slice(0, 9)
    .map((stop) => `${stop.lat},${stop.lng}`)
    .join("|");
  if (via) params.set("waypoints", via);
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function sharedRouteSummary(route: SharedRoute): string {
  return [route.start.label, ...route.stops.map((stop) => stop.label), route.end.label].join(
    " → ",
  );
}

export const GOOGLE_MAPS_WAYPOINT_LIMIT = 9;

function placePoint(
  point: { address?: string; lat: number; lng: number } | null | undefined,
  fallback: string,
): SharedRoutePoint | null {
  if (!point || !isCoord(point.lat, point.lng)) return null;
  return {
    label: cleanLabel(point.address, fallback),
    lat: point.lat,
    lng: point.lng,
  };
}

export function sharedRouteFromPlaces(input: {
  start: { address: string; lat: number; lng: number } | null;
  end: { address: string; lat: number; lng: number } | null;
  stops: Array<{ address: string; lat: number; lng: number }>;
  polyline?: string | null;
}): SharedRoute | null {
  const start = placePoint(input.start, "Start");
  const end = placePoint(input.end, "Destination");
  if (!start || !end) return null;
  const stops = input.stops
    .map((stop, index) => placePoint(stop, `Stop ${index + 1}`))
    .filter((stop): stop is SharedRoutePoint => stop !== null);
  return { start, end, stops, polyline: input.polyline ?? null };
}
