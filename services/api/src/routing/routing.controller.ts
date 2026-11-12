import { Controller, Post, Body } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import {
  fetchOsrmDrivingRoute,
  fetchOsrmNearestPoint,
} from "./osrm";
import { DriveRouteRequestDto, SnapPointRequestDto } from "./routing.dto";

@Controller("v1/me/routing")
export class RoutingController {
  constructor(private readonly config: ConfigService) {}

  @Post("drive")
  async driveRoute(
    @CurrentUser() user: AuthUser,
    @Body() body: DriveRouteRequestDto,
  ) {
    void user;
    const osrmUrl = this.config.get<string>("OSRM_URL")?.trim() || undefined;
    const result = await fetchOsrmDrivingRoute(osrmUrl, body.waypoints);
    return result;
  }

  @Post("snap")
  async snapToRoad(
    @CurrentUser() user: AuthUser,
    @Body() body: SnapPointRequestDto,
  ) {
    void user;
    const osrmUrl = this.config.get<string>("OSRM_URL")?.trim() || undefined;
    const snapped = await fetchOsrmNearestPoint(osrmUrl, body.point);
    return {
      point: snapped ?? body.point,
      snapped: Boolean(snapped),
    };
  }
}
