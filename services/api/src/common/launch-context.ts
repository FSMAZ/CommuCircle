/**
 * API launch context — resolves per-request launch state with authorization.
 */
import { AccountRole, type Account } from "@prisma/client";

import {
  readLaunchConfigFromEnv,
  resolveLaunchState,
  getPublicLaunchState,
  type LaunchAuthorizationContext,
  type LaunchConfig,
  type LaunchState,
} from "../../../../packages/domain/src/launch";

let cachedConfig: LaunchConfig | null = null;

export function getLaunchConfig(): LaunchConfig {
  if (!cachedConfig) {
    cachedConfig = readLaunchConfigFromEnv();
  }
  return cachedConfig;
}

/** Reset cached config (tests). */
export function resetLaunchConfigCache(): void {
  cachedConfig = null;
}

export function buildLaunchAuthorizationContext(
  account?: Pick<Account, "id" | "role" | "email"> | null,
): LaunchAuthorizationContext | null {
  if (!account) return null;
  return {
    accountId: account.id,
    accountRole: account.role === AccountRole.admin ? "admin" : "user",
    email: account.email,
  };
}

function isLocalDevFullProductUnlock(): boolean {
  if (process.env.NODE_ENV === "production") return false;
  const raw = process.env.COMMUCIRCLE_LAUNCH_DEV_UNLOCK?.trim().toLowerCase();
  if (raw === "false" || raw === "0") return false;
  return process.env.NODE_ENV === "development" || raw === "true" || raw === "1";
}

export function getLaunchStateForAccount(
  account?: Pick<Account, "id" | "role" | "email"> | null,
  now: Date = new Date(),
): LaunchState {
  const config = getLaunchConfig();
  const auth = buildLaunchAuthorizationContext(account);

  if (isLocalDevFullProductUnlock() && auth?.accountId) {
    const calendarLaunched =
      now.getTime() >=
      new Date(`${config.launchDateIso}T00:00:00+05:00`).getTime();
    const msUntilLaunch = Math.max(
      0,
      new Date(`${config.launchDateIso}T00:00:00+05:00`).getTime() -
        now.getTime(),
    );
    return {
      launchDate: config.launchDateIso,
      launchMode: "launched",
      preLaunch: false,
      launched: true,
      msUntilLaunch: calendarLaunched ? 0 : msUntilLaunch,
      calendarLaunched,
      previewActive: !calendarLaunched,
    };
  }

  return resolveLaunchState(now, config, auth);
}

/** Public/marketing launch state — never includes authorized preview. */
export function getPublicLaunchStateForApi(now: Date = new Date()): LaunchState {
  return getPublicLaunchState({ now, config: getLaunchConfig() });
}

export function isLaunchPreviewEnabled(): boolean {
  return getLaunchConfig().previewEnabled === true;
}
