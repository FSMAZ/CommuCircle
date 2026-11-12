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
import { UpsertDailyRouteDto } from "./daily-routes.dto";
import { DailyRoutesService } from "./daily-routes.service";

@Controller("v1/me/daily-routes")
@UseGuards(PreLaunchGuard)
export class DailyRoutesController {
  constructor(private readonly routes: DailyRoutesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.routes.list(user.accountId);
  }

  @Get(":id")
  get(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.routes.get(user.accountId, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: UpsertDailyRouteDto) {
    return this.routes.create(user.accountId, body);
  }

  @Patch(":id")
  update(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: UpsertDailyRouteDto,
  ) {
    return this.routes.update(user.accountId, id, body);
  }

  @Delete(":id")
  @HttpCode(200)
  archive(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.routes.archive(user.accountId, id);
  }
}
