import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

export class CaptainVehicleDto {
  @IsString()
  id!: string;

  @IsOptional()
  @IsString()
  vehicleType?: string;

  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsString()
  color?: string;

  @IsOptional()
  @IsString()
  registrationNumber?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(6)
  seatsAvailable?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  year?: number | null;

  @IsOptional()
  @IsString()
  presetId?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photos?: string[];

  @IsOptional()
  @IsString()
  fuelType?: string;

  @IsOptional()
  @Type(() => Number)
  kmPerLiter?: number | null;

  @IsOptional()
  @Type(() => Number)
  perKmChargePkr?: number | null;

  @IsOptional()
  ac?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  vehicleIssues?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  pricingMode?: string;
}

export class CaptainSetupPatchDto {
  @IsOptional()
  @IsString()
  step?: string;

  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(20)
  nic?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  avatarUrl?: string | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CaptainVehicleDto)
  vehicles?: CaptainVehicleDto[];

  @IsOptional()
  @IsString()
  @MaxLength(32)
  drivingLicenseNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  drivingLicensePhotoUrl?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(50)
  experienceYears?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  linkedInUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  instagramUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  twitterUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  bankAccountName?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  bankName?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(34)
  iban?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  easypaisa?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  jazzcash?: string | null;
}
