import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import {
  MEMBER_VISIBLE_VERIFICATIONS,
  normalizePlaceText,
  type PlaceCategoryValue,
} from "./place-text";
import type { PopularPlacesQueryDto, SearchPlacesQueryDto } from "./places.dto";

/** Shown with every response that contains catalogue data (ODbL / CC0). */
export const PLACE_DATA_ATTRIBUTION =
  "Place data © OpenStreetMap contributors (ODbL), cross-checked with Wikidata (CC0).";

export const SEARCH_DEFAULT_LIMIT = 20;
export const POPULAR_DEFAULT_LIMIT = 10;

/** Fields members may see (no internal search text / review notes). */
export type PlaceSummary = {
  id: string;
  slug: string;
  name: string;
  nameUr: string | null;
  aliases: string[];
  category: PlaceCategoryValue;
  lat: number;
  lng: number;
  pickup: { lat: number; lng: number; note: string | null } | null;
  cityId: string;
  area: string | null;
  address: string | null;
  verification: "desk_verified" | "field_verified";
  popularity: number;
};

type PlaceRow = {
  id: string;
  slug: string;
  name: string;
  name_ur: string | null;
  aliases: string[];
  category: PlaceCategoryValue;
  lat: number;
  lng: number;
  pickup_lat: number | null;
  pickup_lng: number | null;
  pickup_note: string | null;
  city_id: string;
  area: string | null;
  address: string | null;
  verification: "desk_verified" | "field_verified";
  popularity: number;
};

function toSummary(r: PlaceRow): PlaceSummary {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    nameUr: r.name_ur,
    aliases: r.aliases,
    category: r.category,
    lat: r.lat,
    lng: r.lng,
    pickup:
      r.pickup_lat !== null && r.pickup_lng !== null
        ? { lat: r.pickup_lat, lng: r.pickup_lng, note: r.pickup_note }
        : null,
    cityId: r.city_id,
    area: r.area,
    address: r.address,
    verification: r.verification,
    popularity: r.popularity,
  };
}

const SELECT_COLUMNS = Prisma.sql`
  p.id, p.slug, p.name, p.name_ur, p.aliases, p.category, p.lat, p.lng,
  p.pickup_lat, p.pickup_lng, p.pickup_note, p.city_id, p.area, p.address,
  p.verification, p.popularity`;

/** Members only ever see active, verified places. */
const VISIBLE = Prisma.sql`p.is_active = true AND p.verification::text IN (${Prisma.join(
  MEMBER_VISIBLE_VERIFICATIONS,
)})`;

const EARTH_M = 6_371_000;

@Injectable()
export class PlacesService {
  constructor(private readonly prisma: PrismaService) {}

  async search(query: SearchPlacesQueryDto) {
    const limit = query.limit ?? SEARCH_DEFAULT_LIMIT;
    const offset = query.offset ?? 0;
    const q = normalizePlaceText(query.q ?? "");
    if (query.q && q.length > 0 && q.length < 2) {
      throw new BadRequestException({
        code: "QUERY_TOO_SHORT",
        message: "Type at least 2 letters to search places.",
      });
    }

    const hasNear = query.nearLat !== undefined;
    if (hasNear && (query.nearLng === undefined || query.radiusM === undefined)) {
      throw new BadRequestException({
        code: "INVALID_NEAR",
        message: "nearLat, nearLng and radiusM must be given together.",
      });
    }

    const where: Prisma.Sql[] = [VISIBLE];
    if (query.city) where.push(Prisma.sql`p.city_id = ${query.city}`);
    if (query.category) {
      where.push(Prisma.sql`p.category::text = ${query.category}`);
    }
    if (query.area) {
      const area = normalizePlaceText(query.area);
      if (area) {
        where.push(
          Prisma.sql`lower(coalesce(p.area, '')) LIKE ${`%${area}%`}`,
        );
      }
    }

    let distanceExpr = Prisma.sql`NULL::double precision`;
    if (hasNear) {
      const lat = query.nearLat!;
      const lng = query.nearLng!;
      const r = query.radiusM!;
      const dLat = (r / EARTH_M) * (180 / Math.PI);
      const dLng = dLat / Math.max(Math.cos((lat * Math.PI) / 180), 0.01);
      // Index-friendly bounding box, then exact haversine.
      where.push(
        Prisma.sql`p.lat BETWEEN ${lat - dLat} AND ${lat + dLat}
          AND p.lng BETWEEN ${lng - dLng} AND ${lng + dLng}`,
      );
      distanceExpr = Prisma.sql`(2 * ${EARTH_M} * asin(sqrt(
        power(sin(radians(p.lat - ${lat}) / 2), 2) +
        cos(radians(${lat})) * cos(radians(p.lat)) *
        power(sin(radians(p.lng - ${lng}) / 2), 2))))`;
      where.push(Prisma.sql`${distanceExpr} <= ${r}`);
    }

    let scoreExpr = Prisma.sql`ln(1 + p.popularity)`;
    if (q) {
      // q is normalised: only letters/digits/spaces — no LIKE wildcards or "|".
      where.push(
        Prisma.sql`(p.search_text LIKE ${`%${q}%`} OR ${q} <% p.search_text)`,
      );
      scoreExpr = Prisma.sql`(
        CASE
          WHEN p.search_text LIKE ${`| ${q} |%`} THEN 100
          WHEN p.search_text LIKE ${`%| ${q} |%`} THEN 90
          WHEN p.search_text LIKE ${`| ${q}%`} THEN 80
          WHEN p.search_text LIKE ${`%| ${q}%`} THEN 70
          WHEN p.search_text LIKE ${`% ${q}%`} THEN 60
          WHEN p.search_text LIKE ${`%${q}%`} THEN 50
          ELSE 0
        END
        + word_similarity(${q}, p.search_text) * 40
        + ln(1 + p.popularity))`;
    }

    const rows = await this.prisma.$queryRaw<
      Array<PlaceRow & { score: number; distance_m: number | null }>
    >`
      SELECT ${SELECT_COLUMNS}, ${scoreExpr} AS score, ${distanceExpr} AS distance_m
      FROM places p
      WHERE ${Prisma.join(where, " AND ")}
      ORDER BY score DESC, distance_m ASC NULLS LAST, p.name ASC, p.id ASC
      LIMIT ${limit + 1} OFFSET ${offset}`;

    const hasMore = rows.length > limit;
    return {
      items: rows.slice(0, limit).map((r) => ({
        ...toSummary(r),
        distanceMeters: r.distance_m === null ? null : Math.round(r.distance_m),
      })),
      limit,
      offset,
      hasMore,
      attribution: PLACE_DATA_ATTRIBUTION,
    };
  }

  async popular(query: PopularPlacesQueryDto) {
    const limit = query.limit ?? POPULAR_DEFAULT_LIMIT;
    const where: Prisma.Sql[] = [VISIBLE];
    if (query.city) where.push(Prisma.sql`p.city_id = ${query.city}`);
    if (query.category) {
      where.push(Prisma.sql`p.category::text = ${query.category}`);
    }
    // Field-verified first, then usage; name keeps order stable while
    // popularity is still 0 everywhere.
    const rows = await this.prisma.$queryRaw<PlaceRow[]>`
      SELECT ${SELECT_COLUMNS}
      FROM places p
      WHERE ${Prisma.join(where, " AND ")}
      ORDER BY p.popularity DESC,
               (p.verification = 'field_verified') DESC,
               p.name ASC, p.id ASC
      LIMIT ${limit}`;
    return {
      items: rows.map(toSummary),
      attribution: PLACE_DATA_ATTRIBUTION,
    };
  }

  async getById(id: string) {
    const rows = await this.prisma.$queryRaw<PlaceRow[]>`
      SELECT ${SELECT_COLUMNS}
      FROM places p
      WHERE p.id = ${id}::uuid AND ${VISIBLE}
      LIMIT 1`;
    const row = rows[0];
    if (!row) {
      throw new NotFoundException({
        code: "PLACE_NOT_FOUND",
        message: "That place isn’t available.",
      });
    }
    return { place: toSummary(row), attribution: PLACE_DATA_ATTRIBUTION };
  }
}
