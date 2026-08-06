import { Type } from "class-transformer";
import {
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from "class-validator";

export class SavedRoutePlaceDto {
  @IsString()
  @MinLength(2)
  @MaxLength(240)
  address!: string;

  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;
}

export class CreateSavedRouteDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string | null;

  @ValidateNested()
  @Type(() => SavedRoutePlaceDto)
  home!: SavedRoutePlaceDto;

  @ValidateNested()
  @Type(() => SavedRoutePlaceDto)
  destination!: SavedRoutePlaceDto;
}

export class FavoriteDriverDto {
  @IsUUID()
  driverAccountId!: string;
}
