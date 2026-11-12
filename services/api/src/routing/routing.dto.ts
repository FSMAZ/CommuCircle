import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNumber,
  Max,
  Min,
  ValidateNested,
} from "class-validator";

export class RouteWaypointDto {
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;
}

export class DriveRouteRequestDto {
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(22)
  @ValidateNested({ each: true })
  @Type(() => RouteWaypointDto)
  waypoints!: RouteWaypointDto[];
}

export class SnapPointRequestDto {
  @ValidateNested()
  @Type(() => RouteWaypointDto)
  point!: RouteWaypointDto;
}
