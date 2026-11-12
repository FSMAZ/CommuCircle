import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from "@nestjs/common";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { PreLaunchGuard } from "../common/pre-launch.guard";
import { CreateCommuteRouteDraftDto } from "./commute-routes.dto";
import { CommuteRoutesService } from "./commute-routes.service";

@Controller("v1/me/routes")
@UseGuards(PreLaunchGuard)
export class CommuteRoutesController {
  constructor(private readonly routes: CommuteRoutesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.routes.listMine(user.accountId);
  }

  @Get(":id")
  get(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.routes.getMine(user.accountId, id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateCommuteRouteDraftDto,
  ) {
    return this.routes.createDraft(user.accountId, body);
  }

  @Delete(":id")
  @HttpCode(200)
  archive(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.routes.archiveMine(user.accountId, id);
  }
}
