import { Type } from "class-transformer";
import {
  IsBoolean,
  IsIn,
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

export class LatLngDto {
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;
}

export class EstimateFareDto {
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  vehicleCode!: string;

  @ValidateNested()
  @Type(() => LatLngDto)
  origin!: LatLngDto;

  @ValidateNested()
  @Type(() => LatLngDto)
  destination!: LatLngDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => LatLngDto)
  driverLocation?: LatLngDto;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100_000)
  tollsPkr?: number;
}

export class CustomPreviewDto {
  @IsUUID()
  calculationId!: string;

  @IsNumber()
  @Min(0)
  @Max(100_000)
  amountPkr!: number;

  @IsOptional()
  @IsBoolean()
  acknowledged?: boolean;
}

export class SubmitOfferDto {
  @IsUUID()
  calculationId!: string;

  @IsUUID()
  routeId!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(80)
  idempotencyKey!: string;

  @IsOptional()
  @IsIn(["competitive", "balanced", "fair", "priority", "premium"])
  strategy?: "competitive" | "balanced" | "fair" | "priority" | "premium";

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100_000)
  customPkr?: number;

  @IsOptional()
  @IsBoolean()
  acknowledged?: boolean;

  @IsOptional()
  @IsUUID()
  rideRequestId?: string;
}

export class SetFuelPriceDto {
  @IsIn(["petrol", "diesel", "cng", "electric"])
  fuelKind!: "petrol" | "diesel" | "cng" | "electric";

  @IsNumber()
  @Min(0.01)
  @Max(10_000)
  pricePkr!: number;

  @IsString()
  @MinLength(2)
  @MaxLength(16)
  unit!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(120)
  source!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  region?: string;
}

export class SimulateFareDto extends EstimateFareDto {
  @IsOptional()
  @IsNumber()
  @Min(0.5)
  @Max(3)
  demandMultiplier?: number;

  @IsOptional()
  @IsNumber()
  @Min(0.01)
  @Max(10_000)
  fuelPricePkr?: number;
}
