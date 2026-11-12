import { Module } from "@nestjs/common";
import { CommuteRoutesModule } from "../commute-routes/commute-routes.module";
import { CommunityModule } from "../community/community.module";
import { DailyRoutesModule } from "../daily-routes/daily-routes.module";
import { AdminController } from "./admin.controller";
import { AdminGuard } from "./admin.guard";
import { AdminService } from "./admin.service";

@Module({
  imports: [CommuteRoutesModule, DailyRoutesModule, CommunityModule],
  controllers: [AdminController],
  providers: [AdminService, AdminGuard],
})
export class AdminModule {}
