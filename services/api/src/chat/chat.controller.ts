import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
} from "@nestjs/common";
import { IsString, MaxLength, MinLength } from "class-validator";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { ChatService } from "./chat.service";

class SendMessageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  body!: string;
}

@Controller("v1/me/chat")
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Post("requests/:requestId/conversation")
  @HttpCode(200)
  open(
    @CurrentUser() user: AuthUser,
    @Param("requestId") requestId: string,
  ) {
    return this.chat.getOrCreateForRequest(user.accountId, requestId);
  }

  @Get("conversations/:id/messages")
  messages(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.chat.listMessages(user.accountId, id);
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
}
