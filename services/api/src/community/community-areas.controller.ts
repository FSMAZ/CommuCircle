import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { PreLaunchGuard } from "../common/pre-launch.guard";
import { CommunityAreasService } from "./community-areas.service";

@Controller("v1/me/community-areas")
@UseGuards(PreLaunchGuard)
export class CommunityAreasController {
  constructor(private readonly areas: CommunityAreasService) {}

  @Get()
  list(@Query("limit") limit?: string, @Query("q") q?: string) {
    const n = Math.min(80, Math.max(1, Number(limit) || 40));
    return this.areas.listPopular(n, q?.trim() || undefined);
  }
}
