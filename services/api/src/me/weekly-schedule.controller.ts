import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { AuthService } from "../auth/auth.service";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import {
  defaultWeeklySchedule,
  isWeeklyScheduleComplete,
  mergeWeeklyScheduleIntoCommutePrefs,
  normalizeWeeklySchedule,
  validateWeeklySchedule,
  type WeeklySchedule,
} from "../common/weekly-schedule";
import { PrismaService } from "../prisma/prisma.service";
import { WeeklyScheduleDto } from "./weekly-schedule.dto";

@Controller("v1/me")
export class WeeklyScheduleController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  @Get("weekly-schedule")
  async getSchedule(@CurrentUser() user: AuthUser) {
    const profile = await this.prisma.profile.findUniqueOrThrow({
      where: { accountId: user.accountId },
      select: { commutePrefs: true, setupCompletedAt: true },
    });

    const prefs = (profile.commutePrefs ?? {}) as Record<string, unknown>;
    const schedule =
      normalizeWeeklySchedule(prefs.weeklySchedule) ?? defaultWeeklySchedule();

    return {
      schedule,
      completed: isWeeklyScheduleComplete(profile.commutePrefs),
      setupCompleted: Boolean(profile.setupCompletedAt),
    };
  }

  @Patch("weekly-schedule")
  async saveSchedule(
    @CurrentUser() user: AuthUser,
    @Body() body: WeeklyScheduleDto,
  ) {
    const schedule = this.parseSchedule(body, false);
    await this.persistSchedule(user.accountId, schedule, false);
    return this.getSchedule(user);
  }

  @Post("weekly-schedule/complete")
  @HttpCode(200)
  async completeSchedule(
    @CurrentUser() user: AuthUser,
    @Body() body: WeeklyScheduleDto,
  ) {
    const profile = await this.prisma.profile.findUniqueOrThrow({
      where: { accountId: user.accountId },
      select: { setupCompletedAt: true },
    });
    if (!profile.setupCompletedAt) {
      throw new BadRequestException({
        code: "ONBOARDING_INCOMPLETE",
        message: "Finish profile onboarding before setting your weekly schedule.",
      });
    }

    const schedule = this.parseSchedule(body, true);
    await this.persistSchedule(user.accountId, schedule, true);
    return this.auth.buildMe(user.accountId);
  }

  private parseSchedule(body: WeeklyScheduleDto, markComplete: boolean): WeeklySchedule {
    const schedule: WeeklySchedule = {
      version: 1,
      days: body.days.map((d) => ({
        day: d.day,
        enabled: d.enabled,
        departureTime: d.departureTime,
        returnTime:
          d.returnTime === undefined || d.returnTime === ""
            ? null
            : d.returnTime,
      })),
      completedAt: markComplete ? new Date().toISOString() : null,
    };

    const error = validateWeeklySchedule(schedule, {
      requireEnabled: markComplete,
    });
    if (error) {
      throw new BadRequestException({
        code: "SCHEDULE_INVALID",
        message: error,
      });
    }

    return schedule;
  }

  private async persistSchedule(
    accountId: string,
    schedule: WeeklySchedule,
    markComplete: boolean,
  ) {
    const profile = await this.prisma.profile.findUniqueOrThrow({
      where: { accountId },
      select: { commutePrefs: true },
    });

    const commutePrefs = mergeWeeklyScheduleIntoCommutePrefs(
      profile.commutePrefs,
      schedule,
      markComplete,
    );

    await this.prisma.profile.update({
      where: { accountId },
      data: {
        commutePrefs: commutePrefs as Prisma.InputJsonValue,
        setupStep: markComplete ? "schedule_done" : "weekly_schedule",
      },
    });
  }
}
