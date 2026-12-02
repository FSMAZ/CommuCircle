import { Module } from "@nestjs/common";

import { MalirGeoController } from "./malir-geo.controller";
import { MalirGeoService } from "./malir-geo.service";

@Module({
  controllers: [MalirGeoController],
  providers: [MalirGeoService],
  exports: [MalirGeoService],
})
export class MalirGeoModule {}
