import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

@Injectable()
export class CommunityAreasService {
  constructor(private readonly prisma: PrismaService) {}

  async upsertArea(input: {
    name: string;
    lat: number;
    lng: number;
    cityId?: string | null;
    cityName?: string | null;
  }) {
    const name = input.name.split(",")[0]?.trim() || input.name.trim();
    if (!name) return null;
    const cityPart = input.cityName?.trim() || "";
    const slug = slugify(
      cityPart ? `${cityPart}-${name}` : name,
    );
    const existing = await this.prisma.communityArea.findUnique({
      where: { slug },
    });
    if (existing) {
      return this.prisma.communityArea.update({
        where: { slug },
        data: {
          useCount: { increment: 1 },
          lat: input.lat,
          lng: input.lng,
        },
      });
    }
    return this.prisma.communityArea.create({
      data: {
        slug,
        name,
        cityId: input.cityId ?? null,
        cityName: input.cityName ?? null,
        lat: input.lat,
        lng: input.lng,
        useCount: 1,
      },
    });
  }

  async feedFromRoute(points: Array<{
    address: string;
    lat: number;
    lng: number;
  }>) {
    for (const p of points) {
      const parts = p.address.split(",").map((x) => x.trim()).filter(Boolean);
      const cityName = parts.length > 1 ? parts[parts.length - 1] : null;
      // "Gate 6, Malir Cantt, Karachi" → feed exact landmark + parent area.
      const labels =
        parts.length >= 3
          ? [parts[0]!, parts[1]!]
          : [parts[0] ?? p.address];
      for (const name of labels) {
        if (!name) continue;
        await this.upsertArea({
          name,
          lat: p.lat,
          lng: p.lng,
          cityName,
        });
      }
    }
  }

  async listPopular(limit = 20, q?: string) {
    const items = await this.prisma.communityArea.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { cityName: { contains: q, mode: "insensitive" } },
            ],
          }
        : undefined,
      orderBy: [{ useCount: "desc" }, { name: "asc" }],
      take: limit,
    });
    return {
      items: items.map((a) => ({
        id: a.id,
        slug: a.slug,
        name: a.name,
        cityId: a.cityId,
        cityName: a.cityName,
        lat: a.lat,
        lng: a.lng,
        useCount: a.useCount,
      })),
    };
  }

  /** Soft score boost when rider pins sit near high-use community areas. */
  async popularityBoost(home: { lat: number; lng: number }, dest: {
    lat: number;
    lng: number;
  }) {
    const areas = await this.prisma.communityArea.findMany({
      orderBy: { useCount: "desc" },
      take: 40,
    });
    let boost = 0;
    for (const a of areas) {
      const nearHome = haversineMeters(home, a) <= 1200;
      const nearDest = haversineMeters(dest, a) <= 1200;
      if (nearHome || nearDest) {
        boost += Math.min(8, 2 + Math.log2(a.useCount + 1));
      }
    }
    return Math.min(16, Math.round(boost));
  }
}

function haversineMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
