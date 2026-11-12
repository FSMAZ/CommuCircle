import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from "@nestjs/common";
import { IsUUID } from "class-validator";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { BlocksService } from "./blocks.service";

class BlockDto {
  @IsUUID()
  accountId!: string;
}

@Controller("v1/me/blocks")
export class BlocksController {
  constructor(private readonly blocks: BlocksService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.blocks.list(user.accountId);
  }

  @Post()
  @HttpCode(201)
  create(@CurrentUser() user: AuthUser, @Body() body: BlockDto) {
    return this.blocks.block(user.accountId, body.accountId);
  }

  @Delete(":accountId")
  @HttpCode(200)
  remove(
    @CurrentUser() user: AuthUser,
    @Param("accountId", ParseUUIDPipe) accountId: string,
  ) {
    return this.blocks.unblock(user.accountId, accountId);
  }
}
