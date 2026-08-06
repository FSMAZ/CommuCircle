import {
  IsBoolean,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

export class PhoneRequestDto {
  @IsString()
  phoneE164!: string;
}

export class OnboardingPatchDto {
  @IsOptional()
  @IsString()
  step?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500_000)
  avatarUrl?: string | null;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  fullName?: string;

  /** Save number during short onboarding (verify later in details setup). */
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phoneE164?: string;

  @IsOptional()
  @IsIn(["employee", "student", "freelancer", "business_owner", "other"])
  persona?: string;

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
  @IsString()
  @MaxLength(120)
  homeArea?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  workArea?: string;

  @IsOptional()
  @IsBoolean()
  notificationsEnabled?: boolean;
}
