import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";
import { Type } from "class-transformer";

export class ProfilePatchDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  displayName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500_000)
  avatarUrl?: string | null;

  @IsOptional()
  @IsIn(["employee", "student", "freelancer", "business_owner", "other"])
  persona?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  nic?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phoneE164?: string;

  @IsOptional()
  @IsBoolean()
  hasVehicle?: boolean;

  @IsOptional()
  @IsObject()
  driverData?: Record<string, unknown> | null;

  @IsOptional()
  @IsObject()
  riderData?: Record<string, unknown> | null;

  @IsOptional()
  @IsObject()
  commutePrefs?: Record<string, unknown> | null;

  @IsOptional()
  @IsObject()
  paymentPrefs?: Record<string, unknown> | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  homeArea?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  workArea?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  homeLat?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  homeLng?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  workLat?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  workLng?: number | null;

  /** Shorthand for commutePrefs.employerName — merged, never blanked. */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  employerName?: string;

  /** Shorthand for commutePrefs.designation — merged, never blanked. */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  designation?: string;
}
