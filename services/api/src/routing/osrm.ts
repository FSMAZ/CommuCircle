export type LatLng = { lat: number; lng: number };

export function haversineMeters(a: LatLng, b: LatLng): number {
  const earthM = 6_371_000;
  const rlat1 = (a.lat * Math.PI) / 180;
  const rlat2 = (b.lat * Math.PI) / 180;
  const dlat = ((b.lat - a.lat) * Math.PI) / 180;
  const dlng = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dlat / 2) ** 2 +
    Math.cos(rlat1) * Math.cos(rlat2) * Math.sin(dlng / 2) ** 2;
  return 2 * earthM * Math.asin(Math.sqrt(h));
}

/** Decode Google/OSRM polyline precision 5 into [lng, lat] pairs. */
export function decodePolyline(
  encoded: string,
  precision = 5,
): Array<[number, number]> {
  const coords: Array<[number, number]> = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  const factor = 10 ** precision;

  while (index < encoded.length) {
    for (const coordName of ["lat", "lng"] as const) {
      let result = 0;
      let shift = 0;
      let byte: number;
      do {
        byte = encoded.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);
      const delta = result & 1 ? ~(result >> 1) : result >> 1;
      if (coordName === "lat") lat += delta;
      else lng += delta;
    }
    coords.push([lng / factor, lat / factor]);
  }
  return coords;
}

/** Encode [lng,lat][] to Google/OSRM polyline precision 5. */
export function encodePolyline(
  coordinates: Array<[number, number]>,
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

export function fallbackDrivingRoute(points: LatLng[]): {
  encodedPolyline: string;
  distanceMeters: number;
  durationSeconds: number;
  provider: "fallback";
} {
  if (points.length < 2) {
    return {
      encodedPolyline: "",
      distanceMeters: 0,
      durationSeconds: 0,
      provider: "fallback",
    };
  }
  let distance = 0;
  const coordinates: Array<[number, number]> = points.map((p) => [p.lng, p.lat]);
  for (let i = 1; i < points.length; i += 1) {
    distance += haversineMeters(points[i - 1]!, points[i]!);
  }
  distance *= 1.25;
  const durationSeconds = Math.round(distance / 8.5);
  return {
    encodedPolyline: encodePolyline(coordinates),
    distanceMeters: Math.round(distance),
    durationSeconds,
    provider: "fallback",
  };
}

export type DrivingRouteResult = {
  encodedPolyline: string;
  distanceMeters: number;
  durationSeconds: number;
  provider: "osrm" | "fallback";
};

/** Public OSRM demo — road geometry when self-hosted OSRM is unavailable. */
export const PUBLIC_OSRM_URL = "https://router.project-osrm.org";

export function resolveOsrmUrls(configured?: string | null): string[] {
  const urls: string[] = [];
  const primary = configured?.trim().replace(/\/$/, "");
  if (primary) urls.push(primary);
  if (!primary || primary !== PUBLIC_OSRM_URL) urls.push(PUBLIC_OSRM_URL);
  return urls;
}

async function fetchOsrmDrivingRouteFromUrl(
  osrmUrl: string,
  points: LatLng[],
): Promise<DrivingRouteResult | null> {
  if (points.length < 2) return null;

  const coordsStr = points.map((p) => `${p.lng},${p.lat}`).join(";");
  // `continue_straight=false` lets OSRM take the natural turn at each via
  // point instead of being forced to carry straight through it — this removes
  // the ugly detours / loops that appeared at intermediate stops.
  const url = `${osrmUrl.replace(/\/$/, "")}/route/v1/driving/${coordsStr}?overview=full&geometries=polyline&steps=false&continue_straight=false`;

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      code?: string;
      routes?: Array<{
        geometry?: string;
        distance?: number;
        duration?: number;
      }>;
    };
    const route = data.routes?.[0];
    if (data.code !== "Ok" || !route?.geometry) return null;
    return {
      encodedPolyline: route.geometry,
      distanceMeters: Math.round(route.distance ?? 0),
      durationSeconds: Math.round(route.duration ?? 0),
      provider: "osrm",
    };
  } catch {
    return null;
  }
}

/** Snap a map pick to the nearest drivable road (OSRM /nearest). */
export async function fetchOsrmNearestPoint(
  configuredUrl: string | undefined,
  point: LatLng,
): Promise<LatLng | null> {
  for (const osrmUrl of resolveOsrmUrls(configuredUrl)) {
    const url = `${osrmUrl}/nearest/v1/driving/${point.lng},${point.lat}?number=1`;
    try {
      const response = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) continue;
      const data = (await response.json()) as {
        code?: string;
        waypoints?: Array<{ location?: [number, number] }>;
      };
      const loc = data.waypoints?.[0]?.location;
      if (data.code !== "Ok" || !loc) continue;
      return { lat: loc[1]!, lng: loc[0]! };
    } catch {
      continue;
    }
  }
  return null;
}

export async function fetchOsrmDrivingRoute(
  configuredUrl: string | undefined,
  points: LatLng[],
): Promise<DrivingRouteResult> {
  if (points.length < 2) {
    return fallbackDrivingRoute(points);
  }

  for (const osrmUrl of resolveOsrmUrls(configuredUrl)) {
    const result = await fetchOsrmDrivingRouteFromUrl(osrmUrl, points);
    if (result) return result;
  }

  return fallbackDrivingRoute(points);
}

/** OSRM-only route fetch for promotion — never returns straight-line fallback. */
export async function fetchOsrmDrivingRouteStrict(
  osrmUrl: string | undefined,
  points: LatLng[],
): Promise<DrivingRouteResult | null> {
  if (!osrmUrl?.trim() || points.length < 2) return null;

  const coordsStr = points.map((p) => `${p.lng},${p.lat}`).join(";");
  const url = `${osrmUrl.replace(/\/$/, "")}/route/v1/driving/${coordsStr}?overview=full&geometries=polyline&steps=false&continue_straight=false`;

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      code?: string;
      routes?: Array<{
        geometry?: string;
        distance?: number;
        duration?: number;
      }>;
    };
    const route = data.routes?.[0];
    if (data.code !== "Ok" || !route?.geometry) return null;
    return {
      encodedPolyline: route.geometry,
      distanceMeters: Math.round(route.distance ?? 0),
      durationSeconds: Math.round(route.duration ?? 0),
      provider: "osrm",
    };
  } catch {
    return null;
  }
}
