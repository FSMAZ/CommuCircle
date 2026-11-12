import { Type } from "class-transformer";
import {
  IsEnum,
  IsInt,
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

export enum PaymentMethodDto {
  cash = "cash",
  easypaisa = "easypaisa",
  jazzcash = "jazzcash",
}

export class DiscoveryPlaceDto {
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
}

export enum PartnerModeDto {
  all = "all",
  car = "car",
  bike = "bike",
  rickshaw = "rickshaw",
  walk = "walk",
}

export class DiscoverySearchDto {
  @ValidateNested()
  @Type(() => DiscoveryPlaceDto)
  home!: DiscoveryPlaceDto;

  @ValidateNested()
  @Type(() => DiscoveryPlaceDto)
  destination!: DiscoveryPlaceDto;

  /** Search radius from rider home to pickup stops (meters). */
  @IsOptional()
  @IsInt()
  @Min(100)
  @Max(3000)
  radiusMeters?: number;

  /** All vehicles, one vehicle type, or a walking partner. */
  @IsOptional()
  @IsEnum(PartnerModeDto)
  partnerMode?: PartnerModeDto;
}

export class CreateRideRequestDto {
  @IsUUID()
  dailyRouteId!: string;

  /** Omit or null to board at route home. */
  @IsOptional()
  @IsUUID()
  stopId?: string | null;

  @ValidateNested()
  @Type(() => DiscoveryPlaceDto)
  home!: DiscoveryPlaceDto;

  @ValidateNested()
  @Type(() => DiscoveryPlaceDto)
  destination!: DiscoveryPlaceDto;

  @IsInt()
  @Min(0)
  @Max(10000)
  walkMeters!: number;

  @IsInt()
  @Min(1)
  @Max(120)
  walkMinutes!: number;

  @IsOptional()
  @IsString()
  @MaxLength(280)
  note?: string | null;

  @IsOptional()
  @IsEnum(PaymentMethodDto)
  paymentMethod?: PaymentMethodDto;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  paymentAccount?: string | null;
}
