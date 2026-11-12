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
import { IsString, MaxLength, MinLength } from "class-validator";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { PreLaunchGuard } from "../common/pre-launch.guard";
import { ChatService } from "./chat.service";

class SendMessageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  body!: string;
}

@Controller("v1/me/chat")
@UseGuards(PreLaunchGuard)
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get("conversations")
  list(@CurrentUser() user: AuthUser) {
    return this.chat.listConversations(user.accountId);
  }

  @Post("routes/:routeId/conversation")
  @HttpCode(200)
  openForRoute(
    @CurrentUser() user: AuthUser,
    @Param("routeId", new ParseUUIDPipe()) routeId: string,
  ) {
    return this.chat.openForRoute(user.accountId, routeId);
  }

  @Post("requests/:requestId/conversation")
  @HttpCode(200)
  open(
    @CurrentUser() user: AuthUser,
    @Param("requestId") requestId: string,
  ) {
    return this.chat.getOrCreateForRequest(user.accountId, requestId);
  }

  @Get("conversations/:id/messages")
  messages(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Query("cursor") cursor?: string,
    @Query("take") take?: string,
  ) {
    return this.chat.listMessages(
      user.accountId,
      id,
      cursor,
      take ? Number(take) : 50,
    );
  }

  @Post("conversations/:id/messages")
  @HttpCode(200)
  send(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() body: SendMessageDto,
  ) {
    return this.chat.sendMessage(user.accountId, id, body.body);
  }

  @Post("conversations/:id/read")
  @HttpCode(200)
  read(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.chat.markRead(user.accountId, id);
  }
}
