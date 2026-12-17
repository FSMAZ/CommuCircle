export const WEEK_DAY_IDS = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
] as const;

export type WeekDayId = (typeof WEEK_DAY_IDS)[number];

export type WeeklyDayEntry = {
  day: WeekDayId;
  enabled: boolean;
  departureTime: string;
  returnTime: string | null;
};

export type WeeklySchedule = {
  version: 1;
  days: WeeklyDayEntry[];
  completedAt?: string | null;
};

export const WEEK_DAY_META: Record<
  WeekDayId,
  { label: string; short: string }
> = {
  Mon: { label: "Monday", short: "Mon" },
  Tue: { label: "Tuesday", short: "Tue" },
  Wed: { label: "Wednesday", short: "Wed" },
  Thu: { label: "Thursday", short: "Thu" },
  Fri: { label: "Friday", short: "Fri" },
  Sat: { label: "Saturday", short: "Sat" },
  Sun: { label: "Sunday", short: "Sun" },
};

export function defaultWeeklySchedule(): WeeklySchedule {
  return {
    version: 1,
    days: WEEK_DAY_IDS.map((day) => ({
      day,
      enabled: day !== "Sat" && day !== "Sun",
      departureTime: "08:00",
      returnTime: day !== "Sat" && day !== "Sun" ? "18:00" : null,
    })),
    completedAt: null,
  };
}

function parseMinutes(value: string): number {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

export function validateWeeklyScheduleClient(
  schedule: WeeklySchedule,
  requireEnabled = true,
): string | null {
  const enabled = schedule.days.filter((d) => d.enabled);
  if (requireEnabled && enabled.length === 0) {
    return "Select at least one day you travel.";
  }

  for (const day of enabled) {
    if (!day.departureTime) {
      return `${WEEK_DAY_META[day.day].label}: add a departure time.`;
    }
    if (
      day.returnTime &&
      parseMinutes(day.returnTime) <= parseMinutes(day.departureTime)
    ) {
      return `${WEEK_DAY_META[day.day].label}: return must be after departure.`;
    }
  }

  return null;
}

const WEEKDAY_IDS: WeekDayId[] = ["Mon", "Tue", "Wed", "Thu", "Fri"];

/** One leave and return time, written onto every day in the week. */
export function withSharedTravelTime(
  days: WeeklyDayEntry[],
  departureTime: string,
  returnTime: string | null,
): WeeklyDayEntry[] {
  return days.map((day) => ({
    ...day,
    departureTime,
    returnTime,
  }));
}

/** Turn a set of days on together and give them the same times. */
export function setTravelDays(
  days: WeeklyDayEntry[],
  enabledDays: readonly WeekDayId[],
  times: { departureTime: string; returnTime: string | null },
): WeeklyDayEntry[] {
  const enabled = new Set<string>(enabledDays);
  return days.map((day) => ({
    ...day,
    enabled: enabled.has(day.day),
    departureTime: times.departureTime,
    returnTime: times.returnTime,
  }));
}

export function weekdayIds(): WeekDayId[] {
  return [...WEEKDAY_IDS];
}

export function formatScheduleSummary(schedule: WeeklySchedule): string {
  const enabled = schedule.days.filter((d) => d.enabled);
  if (!enabled.length) return "No days selected";
  const sample = enabled
    .slice(0, 3)
    .map((d) => {
      const ret = d.returnTime ? ` → ${d.returnTime}` : "";
      return `${WEEK_DAY_META[d.day].short} ${d.departureTime}${ret}`;
    })
    .join(" · ");
  return enabled.length > 3 ? `${sample} +${enabled.length - 3} more` : sample;
}
