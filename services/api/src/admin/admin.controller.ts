import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { AdminGuard } from "./admin.guard";
import { AdminListUsersQueryDto } from "./admin.dto";
import { AdminService } from "./admin.service";

class ReviewDto {
  @IsIn(["approved", "rejected"])
  status!: "approved" | "rejected";

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

class UpsertCommunityAreaDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  cityName?: string | null;

  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;
}

class PatchCommunityAreaDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  cityName?: string | null;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  useCount?: number;
}

@Controller("v1/admin")
@UseGuards(AdminGuard)
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get("stats")
  stats() {
    return this.admin.stats();
  }

  @Get("users")
  listUsers(@Query() query: AdminListUsersQueryDto) {
    return this.admin.listUsers(query);
  }

  @Get("users/:id")
  getUser(@Param("id") id: string) {
    return this.admin.getUser(id);
  }

  @Delete("users/:id")
  @HttpCode(200)
  deleteUser(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.admin.deleteUser(id, user.accountId);
  }

  @Get("routes")
  listRoutes(
    @Query("ownerRole") ownerRole?: "DRIVER" | "RIDER" | "all",
    @Query("accountId") accountId?: string,
  ) {
    return this.admin.listRoutes({
      ownerRole: ownerRole ?? "all",
      accountId,
    });
  }

  @Patch("users/:id/review")
  @HttpCode(200)
  review(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() body: ReviewDto,
  ) {
    return this.admin.setReview(id, user.accountId, body.status, body.note);
  }

  @Get("community-areas")
  communityAreas() {
    return this.admin.listCommunityAreas();
  }

  @Post("community-areas")
  @HttpCode(201)
  createArea(@Body() body: UpsertCommunityAreaDto) {
    return this.admin.createCommunityArea(body);
  }

  @Patch("community-areas/:id")
  @HttpCode(200)
  patchArea(@Param("id") id: string, @Body() body: PatchCommunityAreaDto) {
    return this.admin.updateCommunityArea(id, body);
  }

  @Post("community-areas/import-route/:commuteRouteId")
  @HttpCode(200)
  importRouteStops(@Param("commuteRouteId") commuteRouteId: string) {
    return this.admin.importRouteStopsToCatalog(commuteRouteId);
  }

  @Post("community-areas/promote-stop")
  @HttpCode(201)
  promoteStop(@Body() body: UpsertCommunityAreaDto) {
    return this.admin.promoteStopToCatalog(body);
  }

  @Delete("community-areas/:id")
  @HttpCode(200)
  deleteArea(@Param("id") id: string) {
    return this.admin.deleteCommunityArea(id);
  }

  @Get("corridor-promotion/status")
  corridorPromotionStatus() {
    return this.admin.corridorPromotionStatus();
  }

  @Get("corridor-promotion/dry-run")
  corridorPromotionDryRun(
    @Query("limit") limit?: string,
    @Query("accountId") accountId?: string,
  ) {
    return this.admin.corridorPromotionDryRun({
      limit: limit ? Number(limit) : undefined,
      accountId,
    });
  }

  @Post("corridor-promotion/execute")
  @HttpCode(200)
  corridorPromotionExecute(
    @Body()
    body: {
      limit?: number;
      accountId?: string;
      confirm: boolean;
    },
  ) {
    return this.admin.corridorPromotionExecute(body);
  }

  @Get("launch-preview/status")
  launchPreviewStatus() {
    return this.admin.launchPreviewStatus();
  }
}
