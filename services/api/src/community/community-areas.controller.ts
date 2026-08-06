import { Controller, Get, Query } from "@nestjs/common";
import { CommunityAreasService } from "./community-areas.service";

@Controller("v1/me/community-areas")
export class CommunityAreasController {
  constructor(private readonly areas: CommunityAreasService) {}

  @Get()
  list(@Query("limit") limit?: string) {
    const n = Math.min(40, Math.max(1, Number(limit) || 20));
    return this.areas.listPopular(n);
  }
}
