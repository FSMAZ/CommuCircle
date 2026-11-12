import { Module } from "@nestjs/common";
import { TripLiveService } from "./trip-live.service";
import { TripsController } from "./trips.controller";

@Module({
  controllers: [TripsController],
  providers: [TripLiveService],
  exports: [TripLiveService],
})
export class TripsModule {}
