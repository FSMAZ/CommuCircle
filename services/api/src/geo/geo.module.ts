import { Module } from "@nestjs/common";

import { PrismaModule } from "../prisma/prisma.module";
import { BoardingPointsService } from "./boarding-points.service";
import { GeoController } from "./geo.controller";

@Module({
  imports: [PrismaModule],
  controllers: [GeoController],
  providers: [BoardingPointsService],
  exports: [BoardingPointsService],
})
export class GeoModule {}
