import { Type } from "class-transformer";
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import { ReviewStatus } from "@prisma/client";

export class AdminListUsersQueryDto {
  @IsOptional()
  @IsIn(["driver", "rider", "all"])
  role?: "driver" | "rider" | "all";

  @IsOptional()
  @IsIn(["all", "not_required", "pending", "approved", "rejected"])
  review?: ReviewStatus | "all";

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}
