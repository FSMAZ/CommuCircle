import {
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";
import { Type } from "class-transformer";

export class DriverSetupPatchDto {
  @IsOptional()
  @IsString()
  step?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  vehicleType?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  brand?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  model?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(30)
  color?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  registrationNumber?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(8)
  seatsAvailable?: number;

  @IsOptional()
  @IsObject()
  defaultRoute?: {
    from?: string;
    to?: string;
  } | null;

  @IsOptional()
  @IsObject()
  schedule?: {
    days?: string[];
    departAfter?: string;
    departBefore?: string;
  } | null;
}
