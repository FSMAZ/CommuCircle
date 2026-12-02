import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { PreLaunchGuard } from "../common/pre-launch.guard";
import { ConnectSchedulingService } from "./connect-scheduling.service";

class CreateScheduleDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  kind?: string;

  @IsISO8601()
  startsAt!: string;

  @IsISO8601()
  endsAt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  recurrence?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  locationLabel?: string;
}

class ShareDto {
  @IsString()
  @MinLength(1)
  conversationId!: string;
}

class RespondDto {
  @IsIn(["accepted", "declined"])
  response!: "accepted" | "declined";
}

@Controller("v1/me/connect/schedules")
@UseGuards(PreLaunchGuard)
export class ConnectSchedulingController {
  constructor(private readonly schedules: ConnectSchedulingService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.schedules.listMine(user.accountId);
  }

  @Get("calendar")
  calendar(
    @CurrentUser() user: AuthUser,
    @Query("from") from?: string,
    @Query("to") to?: string,
  ) {
    return this.schedules.calendar(user.accountId, from, to);
  }

  @Post()
  @HttpCode(200)
  create(@CurrentUser() user: AuthUser, @Body() body: CreateScheduleDto) {
    return this.schedules.create(user.accountId, body);
  }

  @Post(":id/share")
  @HttpCode(200)
  share(
    @CurrentUser() user: AuthUser,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() body: ShareDto,
  ) {
    return this.schedules.shareToConversation(
      user.accountId,
      id,
      body.conversationId,
    );
  }

  @Post("shares/:shareId/respond")
  @HttpCode(200)
  respond(
    @CurrentUser() user: AuthUser,
    @Param("shareId", new ParseUUIDPipe()) shareId: string,
    @Body() body: RespondDto,
  ) {
    return this.schedules.respond(user.accountId, shareId, body.response);
  }

  @Post("shares/:shareId/revoke")
  @HttpCode(200)
  revoke(
    @CurrentUser() user: AuthUser,
    @Param("shareId", new ParseUUIDPipe()) shareId: string,
  ) {
    return this.schedules.revoke(user.accountId, shareId);
  }
}
