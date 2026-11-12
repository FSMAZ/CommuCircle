import { Injectable } from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";

export type BoardingPointDto = {
  id: string;
  cityId: string;
  name: string;
  lat: number;
  lng: number;
  district: string | null;
  precise: boolean;
};

@Injectable()
export class BoardingPointsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForCity(input: {
    cityId: string;
    minLat?: number;
    maxLat?: number;
    minLng?: number;
    maxLng?: number;
    limit?: number;
  }): Promise<BoardingPointDto[]> {
    const limit = Math.min(Math.max(input.limit ?? 500, 1), 1500);
    const where: {
      cityId: string;
      active: boolean;
      lat?: { gte: number; lte: number };
      lng?: { gte: number; lte: number };
    } = {
      cityId: input.cityId,
      active: true,
    };

    if (
      typeof input.minLat === "number" &&
      typeof input.maxLat === "number" &&
      typeof input.minLng === "number" &&
      typeof input.maxLng === "number"
    ) {
      where.lat = { gte: input.minLat, lte: input.maxLat };
      where.lng = { gte: input.minLng, lte: input.maxLng };
    }

    return this.prisma.boardingPoint.findMany({
      where,
      take: limit,
      orderBy: { name: "asc" },
      select: {
        id: true,
        cityId: true,
        name: true,
        lat: true,
        lng: true,
        district: true,
        precise: true,
      },
    });
  }

  async countForCity(cityId: string) {
    return this.prisma.boardingPoint.count({
      where: { cityId, active: true },
    });
  }
}
