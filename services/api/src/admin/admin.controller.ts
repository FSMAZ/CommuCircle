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
import { ReviewStatus } from "@prisma/client";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { AdminGuard } from "./admin.guard";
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
  listUsers(
    @Query("role") role?: "driver" | "rider" | "all",
    @Query("review") review?: ReviewStatus | "all",
  ) {
    return this.admin.listUsers({ role, review });
  }

  @Get("users/:id")
  getUser(@Param("id") id: string) {
    return this.admin.getUser(id);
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

  @Delete("community-areas/:id")
  @HttpCode(200)
  deleteArea(@Param("id") id: string) {
    return this.admin.deleteCommunityArea(id);
  }
}
