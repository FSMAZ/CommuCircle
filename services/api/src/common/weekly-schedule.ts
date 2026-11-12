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

export type CommutePrefsShape = {
  days?: string[];
  leaveAfter?: string;
  leaveBefore?: string;
  weeklySchedule?: WeeklySchedule;
  weeklyScheduleCompletedAt?: string | null;
  [key: string]: unknown;
};

const DAY_LABELS: Record<WeekDayId, string> = {
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
  Sun: "Sunday",
};

export function weekDayLabel(day: WeekDayId): string {
  return DAY_LABELS[day];
}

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

function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function parseMinutes(value: string): number {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

export function normalizeWeeklySchedule(
  input: unknown,
): WeeklySchedule | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<WeeklySchedule>;
  if (!Array.isArray(raw.days)) return null;

  const byDay = new Map<WeekDayId, WeeklyDayEntry>();
  for (const entry of raw.days) {
    if (!entry || typeof entry !== "object") continue;
    const day = (entry as WeeklyDayEntry).day;
    if (!WEEK_DAY_IDS.includes(day)) continue;
    const departureTime = String((entry as WeeklyDayEntry).departureTime ?? "");
    const returnTimeRaw = (entry as WeeklyDayEntry).returnTime;
    const returnTime =
      returnTimeRaw === null || returnTimeRaw === undefined || returnTimeRaw === ""
        ? null
        : String(returnTimeRaw);
    byDay.set(day, {
      day,
      enabled: Boolean((entry as WeeklyDayEntry).enabled),
      departureTime: isValidTime(departureTime) ? departureTime : "08:00",
      returnTime: returnTime && isValidTime(returnTime) ? returnTime : null,
    });
  }

  const days = WEEK_DAY_IDS.map(
    (day) =>
      byDay.get(day) ?? {
        day,
        enabled: false,
        departureTime: "08:00",
        returnTime: null,
      },
  );

  return {
    version: 1,
    days,
    completedAt:
      typeof raw.completedAt === "string" ? raw.completedAt : raw.completedAt ?? null,
  };
}

export function validateWeeklySchedule(
  schedule: WeeklySchedule,
  options?: { requireEnabled?: boolean },
): string | null {
  const requireEnabled = options?.requireEnabled ?? true;
  const enabled = schedule.days.filter((d) => d.enabled);
  if (requireEnabled && enabled.length === 0) {
    return "Select at least one travel day.";
  }

  for (const day of enabled) {
    if (!isValidTime(day.departureTime)) {
      return `${weekDayLabel(day.day)}: enter a valid departure time.`;
    }
    if (day.returnTime) {
      if (!isValidTime(day.returnTime)) {
        return `${weekDayLabel(day.day)}: enter a valid return time.`;
      }
      if (parseMinutes(day.returnTime) <= parseMinutes(day.departureTime)) {
        return `${weekDayLabel(day.day)}: return time must be after departure.`;
      }
    }
  }

  return null;
}

export function isWeeklyScheduleComplete(
  commutePrefs: unknown,
): boolean {
  const prefs = (commutePrefs ?? {}) as CommutePrefsShape;
  if (prefs.weeklyScheduleCompletedAt) return true;

  const schedule = normalizeWeeklySchedule(prefs.weeklySchedule);
  if (!schedule?.completedAt) return false;
  return validateWeeklySchedule(schedule) === null;
}

export function mergeWeeklyScheduleIntoCommutePrefs(
  existing: unknown,
  schedule: WeeklySchedule,
  markComplete: boolean,
): CommutePrefsShape {
  const base = (existing ?? {}) as CommutePrefsShape;
  const enabled = schedule.days.filter((d) => d.enabled);
  const first = enabled[0];

  return {
    ...base,
    weeklySchedule: {
      ...schedule,
      completedAt: markComplete
        ? schedule.completedAt ?? new Date().toISOString()
        : schedule.completedAt ?? null,
    },
    weeklyScheduleCompletedAt: markComplete
      ? new Date().toISOString()
      : base.weeklyScheduleCompletedAt ?? null,
    days: enabled.map((d) => d.day),
    leaveAfter: first?.departureTime ?? base.leaveAfter,
    leaveBefore: first?.returnTime ?? first?.departureTime ?? base.leaveBefore,
  };
}
