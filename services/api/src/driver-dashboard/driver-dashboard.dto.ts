import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from "class-validator";

export class StartTripDto {
  @IsUUID()
  dailyRouteId!: string;
}

export class RespondRequestDto {
  @IsOptional()
  @IsUUID()
  requestId?: string;
}

export class CreateReviewDto {
  @IsUUID()
  rideRequestId!: string;

  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  body?: string;
}
