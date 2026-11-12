import { apiRequest } from "@/services/api/client";
import type { MeResponse } from "@/types/api";
import type { WeeklyDayEntry, WeeklySchedule } from "./weekly-schedule.types";

export type WeeklyScheduleResponse = {
  schedule: WeeklySchedule;
  completed: boolean;
  setupCompleted: boolean;
};

export function fetchWeeklySchedule() {
  return apiRequest<WeeklyScheduleResponse>("/v1/me/weekly-schedule");
}

export function saveWeeklySchedule(days: WeeklyDayEntry[]) {
  return apiRequest<WeeklyScheduleResponse>("/v1/me/weekly-schedule", {
    method: "PATCH",
    body: { days },
  });
}

export function completeWeeklySchedule(days: WeeklyDayEntry[]) {
  return apiRequest<MeResponse>("/v1/me/weekly-schedule/complete", {
    method: "POST",
    body: { days },
  });
}
