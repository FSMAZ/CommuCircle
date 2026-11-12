import { Type } from "class-transformer";
import {
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from "class-validator";
import { PlaceDto } from "../daily-routes/daily-routes.dto";

/**
 * Minimal corridor draft for future route builder.
 * Owner role is derived from the authenticated profile — not accepted here.
 */
export class CreateCommuteRouteDraftDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string | null;

  @ValidateNested()
  @Type(() => PlaceDto)
  home!: PlaceDto;

  @ValidateNested()
  @Type(() => PlaceDto)
  destination!: PlaceDto;
}
