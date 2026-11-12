import { Module } from "@nestjs/common";
import { ChatModule } from "../chat/chat.module";
import { TripsModule } from "../trips/trips.module";
import { DriverDashboardController } from "./driver-dashboard.controller";
import { DriverDashboardService } from "./driver-dashboard.service";

@Module({
  imports: [ChatModule, TripsModule],
  controllers: [DriverDashboardController],
  providers: [DriverDashboardService],
})
export class DriverDashboardModule {}
