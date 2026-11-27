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

function asTrimmedString({ value }: { value: unknown }) {
  if (Array.isArray(value)) value = value[0];
  if (value == null) return "";
  return String(value).trim();
}

function blankToUndefined({ value }: { value: unknown }) {
  let next: unknown = Array.isArray(value) ? value[0] : value;
  if (typeof next !== "string") {
    if (next == null) return undefined;
    next = String(next);
  }
  const trimmed = (next as string).trim();
  return trimmed.length ? trimmed : undefined;
}

export class ApplyJobDto {
  @Transform(asTrimmedString)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string;

  @Transform(asTrimmedString)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  /** Accepts common PK formats; multipart fields are normalized to a string first. */
  @Transform(asTrimmedString)
  @IsString({ message: "Enter a valid phone number." })
  @MinLength(7, { message: "Enter a valid phone number." })
  @MaxLength(40, { message: "Enter a valid phone number." })
  @Matches(/^[+\d][\d\s().-]{5,38}$/, {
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
