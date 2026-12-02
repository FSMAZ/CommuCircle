import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Query,
} from "@nestjs/common";

import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { assertRateLimit } from "../common/simple-rate-limit";
import { MALIR_LAYERS, MalirGeoService, type MalirLayerName } from "./malir-geo.service";

function num(raw: unknown, name: string, opts: { min: number; max: number; optional?: boolean; fallback?: number }): number {
  if (raw === undefined || raw === null || raw === "") {
    if (opts.fallback !== undefined) return opts.fallback;
    if (opts.optional) return NaN;
    throw new BadRequestException({ code: "INVALID_PARAM", message: `${name} is required.` });
  }
  const v = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(v) || v < opts.min || v > opts.max) {
    throw new BadRequestException({ code: "INVALID_PARAM", message: `${name} is out of range.` });
  }
  return v;
}

const lat = (raw: unknown, name = "lat") => num(raw, name, { min: -90, max: 90 });
const lon = (raw: unknown, name = "lon") => num(raw, name, { min: -180, max: 180 });
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

function optId(raw: string | undefined, name: string): string | undefined {
  const v = raw?.trim();
  if (!v) return undefined;
  if (!ID_RE.test(v)) throw new BadRequestException({ code: "INVALID_PARAM", message: `${name} is invalid.` });
  return v;
}

/**
 * Malir Cantt / Askari local geo dataset (geo-data/malir-cantt-askari).
 * Authenticated like every member API (global AuthGuard). Every response
 * carries `dataset_version` and the ODbL `attribution`.
 */
@Controller("v1/geo")
export class MalirGeoController {
  constructor(private readonly geo: MalirGeoService) {}

  private limit(user: AuthUser, bucket: string, max: number) {
    const r = assertRateLimit(`malir-geo:${bucket}:${user.accountId}`, max, 60_000);
    if (!r.ok) {
      throw new BadRequestException({ code: "RATE_LIMITED", message: `Slow down — try again in ${r.retryAfterSec}s.` });
    }
  }

  @Get("autocomplete")
  autocomplete(
    @CurrentUser() user: AuthUser,
    @Query("q") q?: string,
    @Query("limit") limitRaw?: string,
    @Query("includeLow") includeLow?: string,
  ) {
    this.limit(user, "search", 180);
    const limit = num(limitRaw, "limit", { min: 1, max: 25, fallback: 10 });
    return this.geo.autocomplete(q ?? "", limit, includeLow === "1" || includeLow === "true");
  }

  @Get("reverse")
  reverse(@CurrentUser() user: AuthUser, @Query("lat") la?: string, @Query("lon") lo?: string) {
    this.limit(user, "reverse", 60);
    return this.geo.reverse(lat(la), lon(lo));
  }

  @Post("snap")
  @HttpCode(200)
  snap(@CurrentUser() user: AuthUser, @Body() body: { lat?: unknown; lon?: unknown; max_distance_m?: unknown }) {
    this.limit(user, "snap", 120);
    const max = num(body?.max_distance_m, "max_distance_m", { min: 1, max: 1000, fallback: 300 });
    return this.geo.snap(lat(body?.lat), lon(body?.lon), max);
  }

  @Get("nearby")
  nearby(
    @CurrentUser() user: AuthUser,
    @Query("lat") la?: string,
    @Query("lon") lo?: string,
    @Query("radius") radiusRaw?: string,
    @Query("limit") limitRaw?: string,
  ) {
    this.limit(user, "nearby", 60);
    const radius = num(radiusRaw, "radius", { min: 10, max: 3000, fallback: 500 });
    const limit = num(limitRaw, "limit", { min: 1, max: 50, fallback: 10 });
    return this.geo.nearby(lat(la), lon(lo), radius, limit);
  }

  @Get("hierarchy")
  hierarchy(@Query("area") area?: string) {
    return this.geo.hierarchy(optId(area, "area"));
  }

  @Get("categories")
  categories() {
    return this.geo.categories();
  }

  @Get("places")
  places(
    @CurrentUser() user: AuthUser,
    @Query("category") category?: string,
    @Query("area") area?: string,
    @Query("lat") la?: string,
    @Query("lon") lo?: string,
    @Query("limit") limitRaw?: string,
    @Query("includeLow") includeLow?: string,
  ) {
    this.limit(user, "places", 60);
    const cat = category?.trim().toUpperCase();
    if (!cat || !/^[A-Z_]{2,32}$/.test(cat)) {
      throw new BadRequestException({ code: "INVALID_PARAM", message: "category is required." });
    }
    const hasPoint = la !== undefined && lo !== undefined;
    const limit = num(limitRaw, "limit", { min: 1, max: 100, fallback: 50 });
    return this.geo.placesByCategory(
      cat,
      optId(area, "area"),
      hasPoint ? lat(la) : undefined,
      hasPoint ? lon(lo) : undefined,
      limit,
      includeLow === "1" || includeLow === "true",
    );
  }

  @Get("chowks")
  chowks(@Query("area") area?: string) {
    return this.geo.chowks(optId(area, "area"));
  }

  @Get("gates")
  gates(@Query("area") area?: string, @Query("type") type?: string) {
    if (type && type !== "checkpost") {
      // access_point_candidate rows are not entrances and are never offered.
      throw new BadRequestException({ code: "INVALID_PARAM", message: "Only type=checkpost is supported." });
    }
    return this.geo.gates(optId(area, "area"));
  }

  @Post("route")
  @HttpCode(200)
  route(
    @CurrentUser() user: AuthUser,
    @Body() body: { from?: { lat?: unknown; lon?: unknown; label?: unknown }; to?: { lat?: unknown; lon?: unknown; label?: unknown } },
  ) {
    this.limit(user, "route", 30);
    const label = (v: unknown) => (typeof v === "string" ? v.slice(0, 120) : undefined);
    return this.geo.route(
      { lat: lat(body?.from?.lat, "from.lat"), lon: lon(body?.from?.lon, "from.lon"), label: label(body?.from?.label) },
      { lat: lat(body?.to?.lat, "to.lat"), lon: lon(body?.to?.lon, "to.lon"), label: label(body?.to?.label) },
    );
  }

  @Get("features/:id")
  async feature(@Param("id") id: string) {
    if (!ID_RE.test(id)) throw new BadRequestException({ code: "INVALID_PARAM", message: "id is invalid." });
    const f = await this.geo.featureById(id);
    if (!f) throw new NotFoundException({ code: "NOT_FOUND", message: "Feature not found." });
    return f;
  }

  @Get("layers/:name")
  @Header("Cache-Control", "private, max-age=3600")
  layer(@Param("name") name: string) {
    if (!(MALIR_LAYERS as readonly string[]).includes(name)) {
      throw new NotFoundException({ code: "NOT_FOUND", message: "Unknown layer." });
    }
    return this.geo.layer(name as MalirLayerName);
  }
}
