import {
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { WEEK_DAY_IDS } from "../common/weekly-schedule";

export class WeeklyDayEntryDto {
  @IsIn([...WEEK_DAY_IDS])
  day!: (typeof WEEK_DAY_IDS)[number];

  @IsBoolean()
  enabled!: boolean;

  @IsString()
  departureTime!: string;

  @IsOptional()
  @IsString()
  returnTime?: string | null;
}

export class WeeklyScheduleDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WeeklyDayEntryDto)
  days!: WeeklyDayEntryDto[];
}
