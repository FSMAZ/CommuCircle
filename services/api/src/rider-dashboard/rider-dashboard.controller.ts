import {
  Body,
  Controller,
  Delete,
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
import {
  CreateSavedRouteDto,
  FavoriteDriverDto,
  CreateRiderReviewDto,
} from "./rider-dashboard.dto";
import { RiderDashboardService } from "./rider-dashboard.service";

@Controller("v1/me/rider")
@UseGuards(PreLaunchGuard)
export class RiderDashboardController {
  constructor(private readonly dashboard: RiderDashboardService) {}

  @Get("dashboard")
  dashboardView(@CurrentUser() user: AuthUser) {
    return this.dashboard.getDashboard(user.accountId);
  }

  @Post("saved-routes")
  saveRoute(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateSavedRouteDto,
  ) {
    return this.dashboard.saveRoute(user.accountId, body);
  }

  @Delete("saved-routes/:id")
  @HttpCode(200)
  deleteSavedRoute(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.dashboard.deleteSavedRoute(user.accountId, id);
  }

  @Post("favorites")
  addFavorite(
    @CurrentUser() user: AuthUser,
    @Body() body: FavoriteDriverDto,
  ) {
    return this.dashboard.addFavorite(user.accountId, body.driverAccountId);
  }

  @Delete("favorites/:driverAccountId")
  @HttpCode(200)
  removeFavorite(
    @CurrentUser() user: AuthUser,
    @Param("driverAccountId", ParseUUIDPipe) driverAccountId: string,
  ) {
    return this.dashboard.removeFavorite(user.accountId, driverAccountId);
  }

  @Post("reviews")
  @HttpCode(201)
  createReview(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateRiderReviewDto,
  ) {
    return this.dashboard.createReview(user.accountId, body);
  }

  @Patch("notifications/:id/read")
  markRead(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.dashboard.markNotificationRead(user.accountId, id);
  }

  @Post("notifications/read-all")
  @HttpCode(200)
  markAllRead(@CurrentUser() user: AuthUser) {
    return this.dashboard.markAllNotificationsRead(user.accountId);
  }
}
