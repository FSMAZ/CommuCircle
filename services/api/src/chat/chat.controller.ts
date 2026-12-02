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
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from "class-validator";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { PreLaunchGuard } from "../common/pre-launch.guard";
import { ChatService } from "./chat.service";

class SendMessageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  body!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  clientMessageId?: string;

  @IsOptional()
  @IsUUID()
  replyToId?: string;
}

class EditMessageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  body!: string;
}

class DeleteMessageDto {
  @IsOptional()
  @IsIn(["everyone", "sender"])
  scope?: "everyone" | "sender";
}

class ReactionDto {
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  emoji!: string;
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
    @Query("q") q?: string,
  ) {
    return this.chat.listMessages(
      user.accountId,
      id,
      cursor,
      take ? Number(take) : 50,
      q,
    );
  }

  @Post("conversations/:id/messages")
  @HttpCode(200)
  send(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() body: SendMessageDto,
  ) {
    return this.chat.sendMessage(user.accountId, id, body.body, {
      clientMessageId: body.clientMessageId,
      replyToId: body.replyToId,
    });
  }

  @Patch("conversations/:id/messages/:messageId")
  @HttpCode(200)
  edit(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Param("messageId", new ParseUUIDPipe()) messageId: string,
    @Body() body: EditMessageDto,
  ) {
    return this.chat.editMessage(user.accountId, id, messageId, body.body);
  }

  @Delete("conversations/:id/messages/:messageId")
  @HttpCode(200)
  remove(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Param("messageId", new ParseUUIDPipe()) messageId: string,
    @Body() body: DeleteMessageDto,
  ) {
    return this.chat.deleteMessage(
      user.accountId,
      id,
      messageId,
      body.scope ?? "everyone",
    );
  }

  @Post("conversations/:id/messages/:messageId/reactions")
  @HttpCode(200)
  react(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Param("messageId", new ParseUUIDPipe()) messageId: string,
    @Body() body: ReactionDto,
  ) {
    return this.chat.addReaction(user.accountId, id, messageId, body.emoji);
  }

  @Delete("conversations/:id/messages/:messageId/reactions")
  @HttpCode(200)
  unreact(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Param("messageId", new ParseUUIDPipe()) messageId: string,
    @Body() body: ReactionDto,
  ) {
    return this.chat.removeReaction(user.accountId, id, messageId, body.emoji);
  }

  @Post("conversations/:id/read")
  @HttpCode(200)
  read(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.chat.markRead(user.accountId, id);
  }
}
