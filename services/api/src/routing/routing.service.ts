import { createHash } from "node:crypto";
import { Injectable, Logger } from "@nestjs/common";
import { CircuitBreaker, TtlCache } from "./route-cache";
import { encodePolyline, type LatLng } from "./polyline";
import { prepareRoutePoints } from "./points";
import {
  NoRoadRoute,
  RoutingProviderError,
  type CalculatedRoute,
  type ProviderRoute,
  type RoutingProvider,
} from "./routing-types";

export const ROUTING_PROVIDER = "ROUTING_PROVIDER";

function km(meters: number | null): number | null {
  if (meters === null) return null;
  return Math.round((meters / 1000) * 100) / 100;
}

function minutes(seconds: number | null): number | null {
  if (seconds === null) return null;
  return Math.round(seconds / 60);
}

function describe(error: unknown): string {
  if (error instanceof RoutingProviderError) return error.cause;
  if (error instanceof NoRoadRoute) return "no_route";
  return error instanceof Error ? error.constructor.name : "unknown";
}

function cacheKey(points: LatLng[], alternatives: boolean, version: string | null): string {
  const body = points.map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join(";");
  return createHash("sha1")
    .update(`driving|${version ?? ""}|${alternatives ? 1 : 0}|${body}`)
    .digest("hex");
}

@Injectable()
export class RoutingService {
  private readonly logger = new Logger(RoutingService.name);
  private readonly cache: TtlCache<CalculatedRoute>;
  private readonly circuit = new CircuitBreaker();
  private pingAt = 0;
  private pingOk = false;

  constructor(private readonly provider: RoutingProvider) {
    const ttlMs = Number(process.env.ROUTING_CACHE_TTL_MS ?? 24 * 60 * 60_000) || 24 * 60 * 60_000;
    this.cache = new TtlCache(ttlMs);
  }

  async calculate(points: LatLng[], alternatives = false): Promise<CalculatedRoute> {
    const prepared = prepareRoutePoints(points);
    const key = cacheKey(prepared, alternatives, this.provider.dataVersion);
    const hit = this.cache.get(key);
    if (hit) return { ...hit, cached: true };

    if (!this.provider.available) {
      return this.straightLine(prepared);
    }

    try {
      const routes = await this.circuit.run(() => this.provider.route(prepared, alternatives));
      const result = this.fromEngine(routes);
      this.cache.set(key, result);
      return result;
    } catch (error) {
      if (error instanceof NoRoadRoute) {
        const result = this.noRoute();
        this.cache.set(key, result);
        return result;
      }
      this.logger.warn(`Routing provider "${this.provider.name}" failed (${describe(error)})`);
      return this.straightLine(prepared);
    }
  }

  /**
   * Save path. A routing problem must not reject the daily route.
   * Client-supplied distance and polyline are not an input here.
   */
  async calculateOrFallback(points: LatLng[]): Promise<CalculatedRoute> {
    try {
      return await this.calculate(points);
    } catch (error) {
      this.logger.warn(`Route save used a straight line (${describe(error)})`);
      const usable = points.filter(
        (p) => Number.isFinite(p.lat) && Number.isFinite(p.lng) && !(p.lat === 0 && p.lng === 0),
      );
      return this.straightLine(usable);
    }
  }

  /** For the health endpoint. Disabled is a normal configuration, not an outage. */
  async health(): Promise<"disabled" | "ok" | "unavailable"> {
    if (!this.provider.available) return "disabled";
    if (Date.now() - this.pingAt < 30_000) return this.pingOk ? "ok" : "unavailable";
    this.pingOk = await this.provider.ping();
    this.pingAt = Date.now();
    return this.pingOk ? "ok" : "unavailable";
  }

  private fromEngine(routes: ProviderRoute[]): CalculatedRoute {
    const primary = routes[0];
    if (!primary) return this.noRoute();
    const alternatives = routes.slice(1, 3).map((route) => ({
      encodedPolyline: route.encodedPolyline,
      distanceMeters: route.distanceMeters,
      durationSeconds: route.durationSeconds,
    }));
    return {
      status: "ok",
      approximate: false,
      encodedPolyline: primary.encodedPolyline,
      distanceMeters: primary.distanceMeters,
      distanceKm: km(primary.distanceMeters),
      durationSeconds: primary.durationSeconds,
      durationMinutes: minutes(primary.durationSeconds),
      legs: primary.legs,
      snapped: primary.snapped.filter((p) => p.lat !== 0 || p.lng !== 0),
      alternatives,
      source: "osrm",
      dataVersion: this.provider.dataVersion,
      trafficAware: false,
      cached: false,
    };
  }

  private noRoute(): CalculatedRoute {
    return {
      status: "no_route",
      approximate: false,
      encodedPolyline: null,
      distanceMeters: null,
      distanceKm: null,
      durationSeconds: null,
      durationMinutes: null,
      legs: [],
      snapped: [],
      alternatives: [],
      source: "osrm",
      dataVersion: this.provider.dataVersion,
      trafficAware: false,
      cached: false,
    };
  }

  private straightLine(points: LatLng[]): CalculatedRoute {
    const encoded = points.length >= 2 ? encodePolyline(points) : null;
    return {
      status: "unavailable",
      approximate: true,
      encodedPolyline: encoded,
      distanceMeters: null,
      distanceKm: null,
      durationSeconds: null,
      durationMinutes: null,
      legs: [],
      snapped: [],
      alternatives: [],
      source: "straight_line",
      dataVersion: null,
      trafficAware: false,
      cached: false,
    };
  }
}

/**
 * What may be written on DailyRoute. Client distance, duration and polyline
 * are intentionally not parameters: the stored numbers come from this result.
 */
export function geometryColumns(result: CalculatedRoute): {
  encodedPolyline: string | null;
  distanceMeters: number | null;
  durationSeconds: number | null;
  geometrySource: "osrm" | "straight_line" | "no_route";
  geometryDataVersion: string | null;
} {
  if (result.status === "ok" && result.source === "osrm") {
    return {
      encodedPolyline: result.encodedPolyline,
      distanceMeters: result.distanceMeters,
      durationSeconds: result.durationSeconds,
      geometrySource: "osrm",
      geometryDataVersion: result.dataVersion,
    };
  }
  if (result.status === "no_route") {
    return {
      encodedPolyline: null,
      distanceMeters: null,
      durationSeconds: null,
      geometrySource: "no_route",
      geometryDataVersion: null,
    };
  }
  return {
    encodedPolyline: result.encodedPolyline,
    distanceMeters: null,
    durationSeconds: null,
    geometrySource: "straight_line",
    geometryDataVersion: null,
  };
}
