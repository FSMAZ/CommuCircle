import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { CommunityAreasController } from "./community-areas.controller";
import { CommunityAreasService } from "./community-areas.service";

@Module({
  imports: [AuthModule],
  controllers: [CommunityAreasController],
  providers: [CommunityAreasService],
  exports: [CommunityAreasService],
})
export class CommunityModule {}
