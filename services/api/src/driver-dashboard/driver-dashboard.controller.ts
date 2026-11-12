import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { PreLaunchGuard } from "../common/pre-launch.guard";
import { CreateReviewDto, StartTripDto } from "./driver-dashboard.dto";
import { DriverDashboardService } from "./driver-dashboard.service";

@Controller("v1/me/driver")
@UseGuards(PreLaunchGuard)
export class DriverDashboardController {
  constructor(private readonly dashboard: DriverDashboardService) {}

  @Get("dashboard")
  dashboardView(@CurrentUser() user: AuthUser) {
    return this.dashboard.getDashboard(user.accountId);
  }

  @Get("trips/history")
  history(@CurrentUser() user: AuthUser) {
    return this.dashboard.history(user.accountId);
  }

  @Post("trips/start")
  start(@CurrentUser() user: AuthUser, @Body() body: StartTripDto) {
    return this.dashboard.startTrip(user.accountId, body.dailyRouteId);
  }

  @Post("trips/:id/pause")
  @HttpCode(200)
  pause(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.dashboard.pauseTrip(user.accountId, id);
  }

  @Post("trips/:id/resume")
  @HttpCode(200)
  resume(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.dashboard.resumeTrip(user.accountId, id);
  }

  @Post("trips/:id/finish")
  @HttpCode(200)
  finish(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.dashboard.finishTrip(user.accountId, id);
  }

  @Patch("ride-requests/:id/accept")
  accept(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.dashboard.respondRequest(user.accountId, id, "accept");
  }

  @Patch("ride-requests/:id/decline")
  decline(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.dashboard.respondRequest(user.accountId, id, "decline");
  }

  @Post("reviews")
  @HttpCode(201)
  createReview(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateReviewDto,
  ) {
    return this.dashboard.createReview(user.accountId, body);
  }

  @Patch("notifications/:id/read")
  @HttpCode(200)
  markNotificationRead(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.dashboard.markNotificationRead(user.accountId, id);
  }
}
