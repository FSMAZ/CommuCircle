import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from "@nestjs/common";
import { IsIn, IsOptional } from "class-validator";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { PreLaunchGuard } from "../common/pre-launch.guard";
import { ConnectCallingService } from "./connect-calling.service";

class StartCallDto {
  @IsOptional()
  @IsIn(["voice", "video"])
  kind?: "voice" | "video";
}

@Controller("v1/me/connect/calls")
@UseGuards(PreLaunchGuard)
export class ConnectCallingController {
  constructor(private readonly calls: ConnectCallingService) {}

  @Post("conversations/:conversationId")
  @HttpCode(200)
  start(
    @CurrentUser() user: AuthUser,
    @Param("conversationId", new ParseUUIDPipe()) conversationId: string,
    @Body() body: StartCallDto,
  ) {
    return this.calls.start(
      user.accountId,
      conversationId,
      body.kind ?? "voice",
    );
  }

  @Post(":callId/accept")
  @HttpCode(200)
  accept(
    @CurrentUser() user: AuthUser,
    @Param("callId", new ParseUUIDPipe()) callId: string,
  ) {
    return this.calls.accept(user.accountId, callId);
  }

  @Post(":callId/reject")
  @HttpCode(200)
  reject(
    @CurrentUser() user: AuthUser,
    @Param("callId", new ParseUUIDPipe()) callId: string,
  ) {
    return this.calls.reject(user.accountId, callId);
  }

  @Post(":callId/hangup")
  @HttpCode(200)
  hangup(
    @CurrentUser() user: AuthUser,
    @Param("callId", new ParseUUIDPipe()) callId: string,
  ) {
    return this.calls.hangup(user.accountId, callId);
  }

  @Get("conversations/:conversationId/history")
  history(
    @CurrentUser() user: AuthUser,
    @Param("conversationId", new ParseUUIDPipe()) conversationId: string,
  ) {
    return this.calls.history(user.accountId, conversationId);
  }
}
