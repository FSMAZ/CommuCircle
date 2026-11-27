import { Transform } from "class-transformer";
import {
  IsEmail,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
  Matches,
} from "class-validator";

function blankToUndefined({ value }: { value: unknown }) {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
}

export class ApplyJobDto {
  @Transform(blankToUndefined)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string;

  @Transform(blankToUndefined)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @Transform(blankToUndefined)
  @IsString()
  @MinLength(7)
  @MaxLength(32)
  @Matches(/^[+\d][\d\s()-]{6,31}$/, {
    message: "Enter a valid phone number.",
  })
  phone!: string;

  @Transform(blankToUndefined)
  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(500)
  portfolioUrl?: string;

  @Transform(blankToUndefined)
  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(500)
  linkedinUrl?: string;

  @Transform(blankToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  experience?: string;

  @Transform(blankToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  coverLetter?: string;
}
