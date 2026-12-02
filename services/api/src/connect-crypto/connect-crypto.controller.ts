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
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { PreLaunchGuard } from "../common/pre-launch.guard";
import { ConnectCryptoService } from "./connect-crypto.service";

class OneTimePrekeyDto {
  @IsInt()
  @Min(0)
  id!: number;

  @IsString()
  @MinLength(16)
  @MaxLength(4096)
  pub!: string;
}

class RegisterDeviceDto {
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  deviceId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  label?: string;

  @IsString()
  @MinLength(16)
  @MaxLength(4096)
  identityKeyPub!: string;

  @IsString()
  @MinLength(16)
  @MaxLength(4096)
  signedPrekeyPub!: string;

  @IsInt()
  @Min(0)
  signedPrekeyId!: number;

  @IsString()
  @MinLength(16)
  @MaxLength(4096)
  signedPrekeySig!: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OneTimePrekeyDto)
  oneTimePrekeys?: OneTimePrekeyDto[];
}

@Controller("v1/me/connect/crypto")
@UseGuards(PreLaunchGuard)
export class ConnectCryptoController {
  constructor(private readonly crypto: ConnectCryptoService) {}

  @Get("devices")
  list(@CurrentUser() user: AuthUser) {
    return this.crypto.listMine(user.accountId);
  }

  @Post("devices")
  @HttpCode(200)
  register(@CurrentUser() user: AuthUser, @Body() body: RegisterDeviceDto) {
    return this.crypto.register(user.accountId, body);
  }

  @Delete("devices/:deviceId")
  @HttpCode(200)
  revoke(
    @CurrentUser() user: AuthUser,
    @Param("deviceId") deviceId: string,
  ) {
    return this.crypto.revoke(user.accountId, deviceId);
  }

  @Get("peers/:accountId/bundle")
  peerBundle(
    @CurrentUser() user: AuthUser,
    @Param("accountId", new ParseUUIDPipe()) accountId: string,
  ) {
    return this.crypto.bundleForAccount(user.accountId, accountId);
  }
}
