/**
 * CommuCircle launch configuration — single source of truth.
 * Import from here (web + API). Do not hardcode launch dates elsewhere.
 */

/** Public launch day (Pakistan time, start of day). */
export const LAUNCH_DATE_ISO = "2026-09-14";

/** IANA timezone for launch countdown display. */
export const LAUNCH_TIMEZONE = "Asia/Karachi";

export type LaunchMode = "pre_launch" | "launched";

export type LaunchState = {
  launchDate: string;
  launchMode: LaunchMode;
  preLaunch: boolean;
  launched: boolean;
  /** Ms until calendar launch; 0 when calendar launch time has passed. */
  msUntilLaunch: number;
  /** Calendar clock has reached launch instant (same for all users). */
  calendarLaunched: boolean;
  /** Authorized preview before calendar launch (admin/test only). */
  previewActive?: boolean;
};

export type LaunchConfig = {
  launchDateIso: string;
  timezone: string;
  /** Force pre-launch for everyone (server dev/staging only). */
  forcePreLaunch?: boolean;
  /** Allow authorized accounts to preview post-launch before calendar launch. */
  previewEnabled?: boolean;
  /** Explicit account ids allowed to preview (server-side allowlist). */
  previewAccountIds?: string[];
  /** Explicit admin emails allowed to preview (server-side allowlist). */
  previewEmails?: string[];
};

export type LaunchAuthorizationContext = {
  accountId?: string;
  accountRole?: "user" | "admin";
  email?: string | null;
};

type LaunchEnv = {
  launchDateIso?: string;
  forceMode?: string;
  now?: Date;
  config?: LaunchConfig;
  auth?: LaunchAuthorizationContext | null;
};

function readForceMode(): string | undefined {
  const raw =
    typeof process !== "undefined"
      ? process.env.COMMUCIRCLE_LAUNCH_MODE?.trim().toLowerCase()
      : typeof globalThis !== "undefined"
        ? (
            globalThis as { __COMMUCIRCLE_LAUNCH_MODE?: string }
          ).__COMMUCIRCLE_LAUNCH_MODE?.trim().toLowerCase()
        : undefined;
  return raw || undefined;
}

function readLaunchDateIso(): string {
  const fromEnv =
    typeof process !== "undefined"
      ? process.env.COMMUCIRCLE_LAUNCH_DATE?.trim()
      : undefined;
  return fromEnv && /^\d{4}-\d{2}-\d{2}$/.test(fromEnv)
    ? fromEnv
    : LAUNCH_DATE_ISO;
}

function parseCsv(value: string | undefined): string[] {
  if (!value?.trim()) return [];
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function readPreviewEnabled(): boolean {
  const raw =
    typeof process !== "undefined"
      ? process.env.COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED?.trim().toLowerCase()
      : undefined;
  return raw === "true" || raw === "1";
}

/** Read server launch config from environment (API / scripts). */
export function readLaunchConfigFromEnv(): LaunchConfig {
  const forceMode = readForceMode();
  return {
    launchDateIso: readLaunchDateIso(),
    timezone: LAUNCH_TIMEZONE,
    forcePreLaunch: forceMode === "force_pre_launch" || forceMode === "pre_launch",
    previewEnabled: readPreviewEnabled(),
    previewAccountIds: parseCsv(
      typeof process !== "undefined"
        ? process.env.COMMUCIRCLE_LAUNCH_PREVIEW_ACCOUNT_IDS
        : undefined,
    ),
    previewEmails: parseCsv(
      typeof process !== "undefined"
        ? process.env.COMMUCIRCLE_LAUNCH_PREVIEW_EMAILS
        : undefined,
    ).map((email) => email.toLowerCase()),
  };
}

/** Instant when the product becomes available (start of launch day, PKT). */
export function getLaunchInstant(
  launchDateIso = readLaunchDateIso(),
): Date {
  return new Date(`${launchDateIso}T00:00:00+05:00`);
}

function isCalendarLaunched(now: Date, launchDateIso: string): boolean {
  return now.getTime() >= getLaunchInstant(launchDateIso).getTime();
}

function isAuthorizedLaunchPreview(
  config: LaunchConfig,
  auth?: LaunchAuthorizationContext | null,
): boolean {
  if (!config.previewEnabled || !auth?.accountId) return false;

  if (auth.accountRole === "admin") return true;

  if (config.previewAccountIds?.includes(auth.accountId)) return true;

  const email = auth.email?.trim().toLowerCase();
  if (email && config.previewEmails?.includes(email)) return true;

  return false;
}

/**
 * Central launch resolver.
 * Calendar launch applies to everyone at 00:00 Asia/Karachi on launch day.
 * Before that, only authorized admin/test accounts may preview post-launch.
 */
export function resolveLaunchState(
  now: Date,
  config: LaunchConfig,
  auth?: LaunchAuthorizationContext | null,
): LaunchState {
  const launchDate = config.launchDateIso;
  const calendarLaunched = isCalendarLaunched(now, launchDate);
  const msUntilLaunch = Math.max(
    0,
    getLaunchInstant(launchDate).getTime() - now.getTime(),
  );

  if (config.forcePreLaunch) {
    return {
      launchDate,
      launchMode: "pre_launch",
      preLaunch: true,
      launched: false,
      msUntilLaunch,
      calendarLaunched,
      previewActive: false,
    };
  }

  if (calendarLaunched) {
    return {
      launchDate,
      launchMode: "launched",
      preLaunch: false,
      launched: true,
      msUntilLaunch: 0,
      calendarLaunched: true,
      previewActive: false,
    };
  }

  if (isAuthorizedLaunchPreview(config, auth)) {
    return {
      launchDate,
      launchMode: "launched",
      preLaunch: false,
      launched: true,
      msUntilLaunch,
      calendarLaunched: false,
      previewActive: true,
    };
  }

  return {
    launchDate,
    launchMode: "pre_launch",
    preLaunch: true,
    launched: false,
    msUntilLaunch,
    calendarLaunched: false,
    previewActive: false,
  };
}

/** Calendar-only launch state (marketing pages, public API, anonymous users). */
export function getPublicLaunchState(env: LaunchEnv = {}): LaunchState {
  const config = env.config ?? {
    launchDateIso: env.launchDateIso ?? readLaunchDateIso(),
    timezone: LAUNCH_TIMEZONE,
    forcePreLaunch:
      env.forceMode === "force_pre_launch" ||
      readForceMode() === "force_pre_launch",
  };
  const now = env.now ?? new Date();
  return resolveLaunchState(now, config, null);
}

export function getLaunchMode(env: LaunchEnv = {}): LaunchMode {
  return getPublicLaunchState(env).launchMode;
}

export function isPreLaunch(env: LaunchEnv = {}): boolean {
  return getLaunchMode(env) === "pre_launch";
}

export function isLaunched(
  now: Date,
  config: LaunchConfig,
  auth?: LaunchAuthorizationContext | null,
): boolean {
  return resolveLaunchState(now, config, auth).launched;
}

/** @deprecated Prefer resolveLaunchState / getPublicLaunchState. Calendar-only. */
export function getLaunchState(env: LaunchEnv = {}): LaunchState {
  return getPublicLaunchState(env);
}

export type CountdownParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

/** Live countdown parts from ms remaining (0 when calendar launch passed). */
export function getCountdownParts(msUntilLaunch: number): CountdownParts {
  if (msUntilLaunch <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSeconds = Math.floor(msUntilLaunch / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

/** Human label e.g. "14 September 2026" in launch timezone. */
export function formatLaunchDateLabel(
  launchDateIso = readLaunchDateIso(),
  timezone = LAUNCH_TIMEZONE,
): string {
  const instant = getLaunchInstant(launchDateIso);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: timezone,
  }).format(instant);
}

/** Short timezone label for UI. */
export function formatLaunchTimezoneLabel(timezone = LAUNCH_TIMEZONE): string {
  try {
    const parts = new Intl.DateTimeFormat("en", {
      timeZone: timezone,
      timeZoneName: "short",
    }).formatToParts(getLaunchInstant());
    return parts.find((p) => p.type === "timeZoneName")?.value ?? timezone;
  } catch {
    return timezone;
  }
}

/** Product surfaces blocked until launch (server + client must align). */
export const POST_LAUNCH_FEATURES = [
  "vehicle_registration",
  "route_creation",
  "ride_search",
  "ride_booking",
  "payments",
  "live_trips",
  "live_tracking",
  "chat",
  "driver_dashboard",
  "rider_discovery",
] as const;

export type PostLaunchFeature = (typeof POST_LAUNCH_FEATURES)[number];

export function isPostLaunchFeatureBlocked(
  _feature: PostLaunchFeature,
  env: LaunchEnv = {},
): boolean {
  return isPreLaunch(env);
}

/** Parse an instant in Asia/Karachi for tests (YYYY-MM-DD HH:mm). */
export function karachiInstant(isoDate: string, time = "00:00"): Date {
  return new Date(`${isoDate}T${time}:00+05:00`);
}
