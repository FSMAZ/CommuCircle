import { Type } from "class-transformer";
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from "class-validator";

const CITY_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** GET /v1/geocoding/search */
export class SearchGeocodeQueryDto {
  @IsString()
  @MinLength(2, { message: "Type at least 2 letters to search." })
  @MaxLength(80)
  q!: string;

  @IsOptional()
  @Matches(CITY_ID, { message: "city must be a city id like 'karachi'" })
  @MaxLength(64)
  city?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  nearLat?: number;

  @ValidateIf((o: SearchGeocodeQueryDto) => o.nearLat !== undefined)
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  nearLng?: number;

  @ValidateIf((o: SearchGeocodeQueryDto) => o.nearLat !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(50_000)
  radiusM?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  limit?: number;
}

/** GET /v1/geocoding/reverse */
export class ReverseGeocodeQueryDto {
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;

  @IsOptional()
  @Matches(CITY_ID, { message: "city must be a city id like 'karachi'" })
  @MaxLength(64)
  city?: string;
}
