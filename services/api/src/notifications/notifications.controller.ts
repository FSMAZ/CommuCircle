import {
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { IsInt, IsOptional, Max, Min } from "class-validator";
import { Type } from "class-transformer";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { NotificationService } from "./notification.service";

class ListQueryDto {
  @IsOptional()
  cursor?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  take?: number;
}

@Controller("v1/me/notifications")
export class NotificationsController {
  constructor(private readonly notifications: NotificationService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: ListQueryDto) {
    return this.notifications.list(user.accountId, query.cursor, query.take);
  }

  @Get("unread-count")
  unreadCount(@CurrentUser() user: AuthUser) {
    return this.notifications.unreadCount(user.accountId);
  }

  @Get(":id")
  async getOne(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    const row = await this.notifications.getOwned(user.accountId, id);
    if (!row) {
      throw new NotFoundException({
        code: "NOTIFICATION_NOT_FOUND",
        message: "That notice was not found.",
      });
    }
    return row;
  }

  @Patch(":id/read")
  async markRead(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    const row = await this.notifications.markRead(user.accountId, id);
    if (!row) {
      throw new NotFoundException({
        code: "NOTIFICATION_NOT_FOUND",
        message: "That notice was not found.",
      });
    }
    return row;
  }

  @Post("read-all")
  @HttpCode(200)
  markAllRead(@CurrentUser() user: AuthUser) {
    return this.notifications.markAllRead(user.accountId);
  }
}
