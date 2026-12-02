import { Module } from "@nestjs/common";

import { MalirGeoModule } from "../malir-geo/malir-geo.module";
import { PrismaModule } from "../prisma/prisma.module";
import { BoardingPointsService } from "./boarding-points.service";
import { GeoController } from "./geo.controller";

@Module({
  imports: [PrismaModule, MalirGeoModule],
  controllers: [GeoController],
  providers: [BoardingPointsService],
  exports: [BoardingPointsService],
})
export class GeoModule {}
