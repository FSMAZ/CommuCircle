import { MinInterval } from "../route-cache";
import { decodePolyline, type LatLng } from "../polyline";
import {
  NoRoadRoute,
  RoutingProviderError,
  type ProviderRoute,
  type RoutingProvider,
  type SnappedPoint,
} from "../routing-types";

type OsrmWaypoint = {
  location?: [number, number];
  distance?: number;
};

type OsrmRoute = {
  geometry?: string;
  distance?: number;
  duration?: number;
  legs?: Array<{ distance?: number; duration?: number }>;
};

type OsrmBody = {
  code?: string;
  routes?: OsrmRoute[];
  waypoints?: OsrmWaypoint[];
};

const NO_ROAD = new Set(["NoRoute", "NoSegment"]);

/**
 * Self-hosted OSRM, car profile, MLD.
 * `geometries=polyline` is precision 5, the format already stored on routes.
 * The public demo host is rejected by the factory and never reached here.
 */
export class OsrmProvider implements RoutingProvider {
  readonly name = "osrm";
  readonly available = true;
  private readonly throttle = new MinInterval(50);

  constructor(
    private readonly baseUrl: string,
    private readonly timeoutMs: number,
    private readonly userAgent: string,
    readonly dataVersion: string | null,
  ) {}

  async route(points: LatLng[], alternatives: boolean): Promise<ProviderRoute[]> {
    const coords = points.map((p) => `${p.lng},${p.lat}`).join(";");
    const url = new URL(`/route/v1/driving/${coords}`, this.baseUrl);
    url.searchParams.set("overview", "full");
    url.searchParams.set("geometries", "polyline");
    url.searchParams.set("steps", "false");
    url.searchParams.set("annotations", "false");
    url.searchParams.set("alternatives", alternatives ? "true" : "false");

    const body = await this.throttle.run(() => this.fetchBody(url.toString()));
    return parseRoutes(body, points.length);
  }

  async ping(): Promise<boolean> {
    try {
      const url = new URL("/nearest/v1/driving/67.0011,24.8607", this.baseUrl);
      url.searchParams.set("number", "1");
      const body = await this.fetchBody(url.toString());
      return Boolean(body && typeof body === "object" && (body as OsrmBody).code === "Ok");
    } catch {
      return false;
    }
  }

  private async fetchBody(url: string): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "application/json", "User-Agent": this.userAgent },
      });
      let body: unknown = null;
      try {
        body = await response.json();
      } catch {
        body = null;
      }
      const code =
        body && typeof body === "object" ? (body as OsrmBody).code : undefined;
      if (code && NO_ROAD.has(code)) throw new NoRoadRoute();
      if (!response.ok) {
        throw new RoutingProviderError("Routing engine HTTP error", "http");
      }
      return body;
    } catch (error) {
      if (error instanceof NoRoadRoute || error instanceof RoutingProviderError) throw error;
      if (error instanceof Error && error.name === "AbortError") {
        throw new RoutingProviderError("Timed out", "timeout");
      }
      throw new RoutingProviderError("Network error", "network");
    } finally {
      clearTimeout(timer);
    }
  }
}

function parseRoutes(body: unknown, inputCount: number): ProviderRoute[] {
  if (!body || typeof body !== "object") {
    throw new RoutingProviderError("Routing engine returned an empty body", "http");
  }
  const parsed = body as OsrmBody;
  if (parsed.code && NO_ROAD.has(parsed.code)) throw new NoRoadRoute();
  if (parsed.code !== "Ok" || !Array.isArray(parsed.routes) || parsed.routes.length === 0) {
    throw new RoutingProviderError("Routing engine rejected the route", "http");
  }

  const snapped = (parsed.waypoints ?? []).slice(0, inputCount).map(toSnap);
  return parsed.routes.slice(0, 3).map((route) => {
    const encoded = route.geometry ?? "";
    let decoded: LatLng[] = [];
    try {
      decoded = encoded ? decodePolyline(encoded) : [];
    } catch {
      decoded = [];
    }
    if (decoded.length < 2) {
      throw new RoutingProviderError("Routing engine returned no geometry", "http");
    }
    const legs = (route.legs ?? []).map((leg) => ({
      distanceMeters: Math.max(0, Math.round(leg.distance ?? 0)),
      durationSeconds: Math.max(0, Math.round(leg.duration ?? 0)),
    }));
    return {
      encodedPolyline: encoded,
      distanceMeters: Math.max(0, Math.round(route.distance ?? 0)),
      durationSeconds: Math.max(0, Math.round(route.duration ?? 0)),
      legs,
      snapped,
    };
  });
}

function toSnap(waypoint: OsrmWaypoint): SnappedPoint {
  const [lng, lat] = waypoint.location ?? [];
  return {
    lat: typeof lat === "number" ? lat : 0,
    lng: typeof lng === "number" ? lng : 0,
    distanceFromInputMeters: Math.max(0, Math.round(waypoint.distance ?? 0)),
  };
}
