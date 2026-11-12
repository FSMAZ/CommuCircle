import { Type } from "class-transformer";
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from "class-validator";
import { PLACE_CATEGORIES, type PlaceCategoryValue } from "./place-text";

const CITY_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** GET /v1/places/search */
export class SearchPlacesQueryDto {
  /** Free text (name, alias, keyword, area). Empty → filtered listing. */
  @IsOptional()
  @IsString()
  @MaxLength(80)
  q?: string;

  @IsOptional()
  @IsIn(PLACE_CATEGORIES)
  category?: PlaceCategoryValue;

  @IsOptional()
  @Matches(CITY_ID, { message: "city must be a city id like 'karachi'" })
  @MaxLength(64)
  city?: string;

  /** Neighbourhood text, matched against the place's `area`. */
  @IsOptional()
  @IsString()
  @MaxLength(80)
  area?: string;

  /** Proximity filter: all three of nearLat, nearLng and radiusM together. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  nearLat?: number;

  @ValidateIf((o: SearchPlacesQueryDto) => o.nearLat !== undefined)
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  nearLng?: number;

  @ValidateIf((o: SearchPlacesQueryDto) => o.nearLat !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(50_000)
  radiusM?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000)
  offset?: number;
}

/** GET /v1/places/popular */
export class PopularPlacesQueryDto {
  @IsOptional()
  @IsIn(PLACE_CATEGORIES)
  category?: PlaceCategoryValue;

  @IsOptional()
  @Matches(CITY_ID, { message: "city must be a city id like 'karachi'" })
  @MaxLength(64)
  city?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  limit?: number;
}
