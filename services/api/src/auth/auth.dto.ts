import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

export class DeviceHintDto {
  @IsOptional()
  @IsString()
  fingerprint?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  label?: string;

  @IsOptional()
  @IsString()
  userAgent?: string;
}

export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(40)
  displayName!: string;

  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => DeviceHintDto)
  device?: DeviceHintDto;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  referralCode?: string;

  @IsBoolean()
  acceptTerms!: boolean;

  @IsBoolean()
  acceptPrivacy!: boolean;
}

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  password!: string;

  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => DeviceHintDto)
  device?: DeviceHintDto;
}

export class GoogleDto {
  @IsString()
  idToken!: string;

  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => DeviceHintDto)
  device?: DeviceHintDto;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  referralCode?: string;

  @IsOptional()
  @IsBoolean()
  acceptTerms?: boolean;

  @IsOptional()
  @IsBoolean()
  acceptPrivacy?: boolean;
}

export class RefreshDto {
  @IsOptional()
  @IsString()
  refreshToken?: string;
}

export class ForgotPasswordDto {
  @IsEmail()
  email!: string;
}

export class ResetPasswordDto {
  @IsEmail()
  email!: string;

  @IsString()
  @Matches(/^[0-9]{6}$/)
  otp!: string;

  @IsString()
  @MinLength(8)
  newPassword!: string;
}

export class OtpConfirmDto {
  @IsString()
  @Matches(/^[0-9]{6}$/)
  otp!: string;
}

export class ConsentsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ConsentItemDto)
  acceptances!: ConsentItemDto[];
}

export class ConsentItemDto {
  @IsString()
  code!: string;

  @IsString()
  version!: string;
}

export class PatchMeDto {
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  displayName!: string;
}

export class TrustDeviceDto {
  @IsString()
  fingerprint!: string;

  @IsString()
  @MaxLength(64)
  label!: string;
}
