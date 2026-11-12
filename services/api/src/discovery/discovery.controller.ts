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
import {
  CreateRideRequestDto,
  DiscoverySearchDto,
} from "./discovery.dto";
import { DiscoveryService } from "./discovery.service";

@Controller("v1/me/discovery")
@UseGuards(PreLaunchGuard)
export class DiscoveryController {
  constructor(private readonly discovery: DiscoveryService) {}

  @Get()
  bootstrap(@CurrentUser() user: AuthUser) {
    return this.discovery.bootstrap(user.accountId);
  }

  @Post("search")
  search(@CurrentUser() user: AuthUser, @Body() body: DiscoverySearchDto) {
    return this.discovery.search(user.accountId, body);
  }

  @Post("area")
  area(@CurrentUser() user: AuthUser, @Body() body: DiscoverySearchDto) {
    return this.discovery.areaPeers(user.accountId, body);
  }
}

@Controller("v1/me/ride-requests")
@UseGuards(PreLaunchGuard)
export class RideRequestsController {
  constructor(private readonly discovery: DiscoveryService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.discovery.listRequests(user.accountId);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: CreateRideRequestDto) {
    return this.discovery.createRequest(user.accountId, body);
  }

  @Get(":id")
  get(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.discovery.getRequest(user.accountId, id);
  }

  @Patch(":id/cancel")
  @HttpCode(200)
  cancel(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.discovery.cancelRequest(user.accountId, id);
  }
}
