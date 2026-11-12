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
import {
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { PreLaunchGuard } from "../common/pre-launch.guard";
import { TripLiveService } from "./trip-live.service";

class LiveLocationDto {
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;

  @IsOptional()
  @IsNumber()
  heading?: number;

  @IsOptional()
  @IsString()
  recordedAt?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  accuracyMeters?: number;
}

@Controller("v1/me/trips")
@UseGuards(PreLaunchGuard)
export class TripsController {
  constructor(private readonly live: TripLiveService) {}

  @Post(":id/location")
  @HttpCode(200)
  update(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: LiveLocationDto,
  ) {
    return this.live.updateLocation(user.accountId, id, body);
  }

  @Get(":id/location")
  get(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.live.getLocation(user.accountId, id);
  }
}
