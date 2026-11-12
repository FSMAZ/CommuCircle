import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PlacesModule } from "../places/places.module";
import { GEOCODING_PROVIDER } from "./geocoding.constants";
import { GeocodingController } from "./geocoding.controller";
import { createGeocodingProvider } from "./geocoding-provider.factory";
import { GeocodingService } from "./geocoding.service";

@Module({
  imports: [AuthModule, PlacesModule],
  controllers: [GeocodingController],
  providers: [
    GeocodingService,
    { provide: GEOCODING_PROVIDER, useFactory: () => createGeocodingProvider() },
  ],
  exports: [GeocodingService],
})
export class GeocodingModule {}
