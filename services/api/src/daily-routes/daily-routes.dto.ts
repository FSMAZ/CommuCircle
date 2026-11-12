import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from "class-validator";

export enum ScheduleModeDto {
  weekdays = "weekdays",
  weekends = "weekends",
  daily = "daily",
  custom = "custom",
}

export enum RouteKindDto {
  fixed = "fixed",
  custom = "custom",
}

export enum RouteStopKindDto {
  pickup = "pickup",
  dropoff = "dropoff",
}

export class PlaceDto {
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

  @IsOptional()
  @IsString()
  @MaxLength(256)
  placeId?: string | null;

  @IsOptional()
  @IsInt()
  @Min(50)
  @Max(2000)
  radiusMeters?: number;

  @IsOptional()
  @IsString()
  @MaxLength(8)
  arrivalTime?: string | null;
}

export class RouteStopInputDto {
  @IsEnum(RouteStopKindDto)
  kind!: RouteStopKindDto;

  @IsInt()
  @Min(0)
  @Max(40)
  sequence!: number;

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

  @IsOptional()
  @IsString()
  @MaxLength(256)
  placeId?: string | null;

  @IsOptional()
  @IsInt()
  @Min(50)
  @Max(2000)
  radiusMeters?: number;

  @IsOptional()
  @IsString()
  @MaxLength(8)
  arrivalTime?: string | null;

  @IsOptional()
  @IsBoolean()
  optional?: boolean;
}

export class UpsertDailyRouteDto {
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

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RouteStopInputDto)
  @ArrayMaxSize(20)
  stops!: RouteStopInputDto[];

  @IsInt()
  @Min(1)
  @Max(8)
  seatsAvailable!: number;

  @IsOptional()
  @IsEnum(RouteKindDto)
  routeKind?: RouteKindDto;

  @IsEnum(ScheduleModeDto)
  scheduleMode!: ScheduleModeDto;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(7)
  @IsString({ each: true })
  scheduleDays!: string[];

  @IsOptional()
  @IsString()
  encodedPolyline?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  distanceMeters?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  durationSeconds?: number | null;
}
