import {
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  Body,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import { IsBoolean, IsOptional, IsString, MaxLength } from "class-validator";
import { Transform } from "class-transformer";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { PreLaunchGuard } from "../common/pre-launch.guard";
import { ConnectMediaService } from "./connect-media.service";

class AttachmentMetaDto {
  @IsOptional()
  @Transform(({ value }) => value === true || value === "true" || value === "1")
  @IsBoolean()
  clientEncrypted?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  encScheme?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  clientMessageId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  caption?: string;
}

@Controller("v1/me/chat")
@UseGuards(PreLaunchGuard)
export class ConnectMediaController {
  constructor(private readonly media: ConnectMediaService) {}

  @Post("conversations/:id/attachments")
  @HttpCode(200)
  @UseInterceptors(
    FileInterceptor("file", {
      storage: memoryStorage(),
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  upload(
    @CurrentUser() user: AuthUser,
    @Param("id", new ParseUUIDPipe()) id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: AttachmentMetaDto,
  ) {
    return this.media.uploadAndSend(user.accountId, id, file, body);
  }

  @Get("conversations/:id/media")
  list(
    @CurrentUser() user: AuthUser,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.media.listMedia(user.accountId, id);
  }
}
