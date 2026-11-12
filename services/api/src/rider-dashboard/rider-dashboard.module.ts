import { Module } from "@nestjs/common";
import { BlocksModule } from "../blocks/blocks.module";
import { RiderDashboardController } from "./rider-dashboard.controller";
import { RiderDashboardService } from "./rider-dashboard.service";

@Module({
  imports: [BlocksModule],
  controllers: [RiderDashboardController],
  providers: [RiderDashboardService],
})
export class RiderDashboardModule {}
