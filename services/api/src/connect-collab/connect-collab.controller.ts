import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  ArrayMinSize,
  IsArray,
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
} from "class-validator";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { PreLaunchGuard } from "../common/pre-launch.guard";
import { ConnectCollabService } from "./connect-collab.service";

class CreatePollDto {
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  question!: string;

  @IsArray()
  @ArrayMinSize(2)
  @IsString({ each: true })
  options!: string[];

  @IsOptional()
  @IsBoolean()
  allowMultiple?: boolean;

  @IsOptional()
  @IsBoolean()
  anonymous?: boolean;

  @IsOptional()
  @IsString()
  closesAt?: string;
}

class VoteDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID("4", { each: true })
  optionIds!: string[];
}

class CreateTaskDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsUUID()
  assigneeAccountId?: string;

  @IsOptional()
  @IsString()
  priority?: string;

  @IsOptional()
  @IsString()
  dueAt?: string;
}

class TaskStatusDto {
  @IsIn(["pending", "in_progress", "completed"])
  status!: "pending" | "in_progress" | "completed";
}

class LocationDto {
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;

  @IsOptional()
  @IsNumber()
  accuracyM?: number;

  @IsOptional()
  @IsNumber()
  @Min(60)
  @Max(14400)
  durationSec?: number;
}

@Controller("v1/me/connect")
@UseGuards(PreLaunchGuard)
export class ConnectCollabController {
  constructor(private readonly collab: ConnectCollabService) {}

  @Post("conversations/:id/polls")
  @HttpCode(200)
  createPoll(
    @CurrentUser() user: AuthUser,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() body: CreatePollDto,
  ) {
    return this.collab.createPoll(user.accountId, id, body);
  }

  @Post("polls/:pollId/votes")
  @HttpCode(200)
  vote(
    @CurrentUser() user: AuthUser,
    @Param("pollId", new ParseUUIDPipe()) pollId: string,
    @Body() body: VoteDto,
  ) {
    return this.collab.vote(user.accountId, pollId, body.optionIds);
  }

  @Post("polls/:pollId/close")
  @HttpCode(200)
  closePoll(
    @CurrentUser() user: AuthUser,
    @Param("pollId", new ParseUUIDPipe()) pollId: string,
  ) {
    return this.collab.closePoll(user.accountId, pollId);
  }

  @Get("conversations/:id/tasks")
  listTasks(
    @CurrentUser() user: AuthUser,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.collab.listTasks(user.accountId, id);
  }

  @Post("conversations/:id/tasks")
  @HttpCode(200)
  createTask(
    @CurrentUser() user: AuthUser,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() body: CreateTaskDto,
  ) {
    return this.collab.createTask(user.accountId, id, body);
  }

  @Patch("tasks/:taskId")
  @HttpCode(200)
  updateTask(
    @CurrentUser() user: AuthUser,
    @Param("taskId", new ParseUUIDPipe()) taskId: string,
    @Body() body: TaskStatusDto,
  ) {
    return this.collab.updateTaskStatus(user.accountId, taskId, body.status);
  }

  @Post("conversations/:id/location")
  @HttpCode(200)
  startLocation(
    @CurrentUser() user: AuthUser,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() body: LocationDto,
  ) {
    return this.collab.startLocationShare(user.accountId, id, body);
  }

  @Patch("location/:shareId")
  @HttpCode(200)
  updateLocation(
    @CurrentUser() user: AuthUser,
    @Param("shareId", new ParseUUIDPipe()) shareId: string,
    @Body() body: LocationDto,
  ) {
    return this.collab.updateLocationShare(user.accountId, shareId, body);
  }

  @Post("location/:shareId/stop")
  @HttpCode(200)
  stopLocation(
    @CurrentUser() user: AuthUser,
    @Param("shareId", new ParseUUIDPipe()) shareId: string,
  ) {
    return this.collab.stopLocationShare(user.accountId, shareId);
  }

  @Get("conversations/:id/location")
  getLocation(
    @CurrentUser() user: AuthUser,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.collab.getActiveLocation(user.accountId, id);
  }
}
