import { Module } from "@nestjs/common";
import { CommunityModule } from "../community/community.module";
import { DailyRoutesController } from "./daily-routes.controller";
import { DailyRoutesService } from "./daily-routes.service";

@Module({
  imports: [CommunityModule],
  controllers: [DailyRoutesController],
  providers: [DailyRoutesService],
  exports: [DailyRoutesService],
})
export class DailyRoutesModule {}
