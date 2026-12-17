import { Module } from "@nestjs/common";
import { CommunityModule } from "../community/community.module";
import {
  DiscoveryController,
  RideRequestsController,
} from "./discovery.controller";
import { DiscoveryService } from "./discovery.service";
import { RouteCellIndexService } from "./route-cell-index.service";

@Module({
  imports: [CommunityModule],
  controllers: [DiscoveryController, RideRequestsController],
  providers: [DiscoveryService, RouteCellIndexService],
  exports: [RouteCellIndexService],
})
export class DiscoveryModule {}
