import { Module } from "@nestjs/common";
import { CommunityModule } from "../community/community.module";
import { CommuteRoutesModule } from "../commute-routes/commute-routes.module";
import { CorridorPromotionService } from "./corridor-promotion.service";
import { DailyRoutesController } from "./daily-routes.controller";
import { DailyRoutesService } from "./daily-routes.service";

@Module({
  imports: [CommunityModule, CommuteRoutesModule],
  controllers: [DailyRoutesController],
  providers: [DailyRoutesService, CorridorPromotionService],
  exports: [DailyRoutesService, CorridorPromotionService],
})
export class DailyRoutesModule {}
