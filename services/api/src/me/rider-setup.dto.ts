import {
  IsBoolean,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

export class RiderSetupPatchDto {
  @IsOptional()
  @IsString()
  step?: string;

  @IsOptional()
  @IsObject()
  commuteRoute?: {
    from?: string;
    to?: string;
  } | null;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  pickupArea?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  dropoffArea?: string;

  @IsOptional()
  @IsObject()
  travelTime?: {
    departAfter?: string;
    departBefore?: string;
  } | null;

  @IsOptional()
  @IsObject()
  preferences?: {
    preferQuiet?: boolean;
    womenPreferred?: boolean;
    flexiblePickup?: boolean;
    maxWalkMinutes?: number;
  } | null;
}
