/**
 * Production safety guards for destructive CLI operations.
 * Kept pure for regression testing.
 */

export type EnvLike = Record<string, string | undefined>;

export function assertDbWipeAllowed(env: EnvLike = process.env): void {
  if (env.DB_WIPE_CONFIRM !== "yes") {
    throw new Error(
      "Refusing db:wipe-users — set DB_WIPE_CONFIRM=yes to confirm.",
    );
  }
  if (
    env.NODE_ENV === "production" &&
    env.DB_WIPE_ALLOW_PRODUCTION !== "yes"
  ) {
    throw new Error(
      "Refusing db:wipe-users in production — also set DB_WIPE_ALLOW_PRODUCTION=yes.",
    );
  }
}

/** OTP_DEV_FIXED is for local dev only — never in production. */
export function resolveOtpCode(env: EnvLike = process.env): string | null {
  if (env.NODE_ENV === "production" && env.OTP_DEV_FIXED?.trim()) {
    throw new Error(
      "OTP_DEV_FIXED must not be set when NODE_ENV=production.",
    );
  }
  const fixed = env.OTP_DEV_FIXED?.trim();
  if (fixed && /^\d{6}$/.test(fixed)) {
    return fixed;
  }
  return null;
}

export function assertAdminSeedAllowed(env: EnvLike = process.env): {
  email: string;
  password: string;
  rotatePassword: boolean;
} {
  const email = (env.ADMIN_EMAIL || "admin@commucircle.com").toLowerCase();
  const password = env.ADMIN_PASSWORD?.trim() ?? "";
  const isProd = env.NODE_ENV === "production";
  const defaultPassword = "CcLivePreview!2026";

  if (isProd && !password) {
    throw new Error(
      "ADMIN_PASSWORD is required when seeding admin in production.",
    );
  }
  if (isProd && password === defaultPassword) {
    throw new Error(
      "Refusing default admin password in production — set a strong ADMIN_PASSWORD.",
    );
  }

  return {
    email,
    password: password || defaultPassword,
    rotatePassword: env.ADMIN_SEED_ROTATE === "true" || !isProd,
  };
}
