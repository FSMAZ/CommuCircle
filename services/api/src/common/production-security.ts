export type EnvLike = Record<string, string | undefined>;

/**
 * Refuses a production boot with local secrets or dev-only switches.
 * Development and test are unchanged so local debugging can stay on.
 */
export function assertProductionRuntime(env: EnvLike = process.env): void {
  if (env.NODE_ENV !== "production") return;

  const problems: string[] = [];
  const jwt = env.JWT_SECRET?.trim() ?? "";
  if (
    jwt.length < 32 ||
    jwt.includes("dev-change-me") ||
    jwt.includes("CHANGE_ME")
  ) {
    problems.push(
      "JWT_SECRET must be a unique value of at least 32 characters.",
    );
  }
  if (env.DEV_CORS_ANY === "true") {
    problems.push("DEV_CORS_ANY must not be true in production.");
  }
  if (env.COOKIE_SECURE !== "true") {
    problems.push("COOKIE_SECURE must be true in production.");
  }
  if (env.OTP_DEV_FIXED?.trim()) {
    problems.push("OTP_DEV_FIXED must not be set in production.");
  }
  const databaseUrl = env.DATABASE_URL ?? "";
  if (
    !databaseUrl ||
    databaseUrl.includes("commucircle:commucircle@") ||
    databaseUrl.includes("CHANGE_ME")
  ) {
    problems.push(
      "DATABASE_URL must not use the local default password in production.",
    );
  }
  if (problems.length > 0) {
    throw new Error(
      `Refusing to start in production:\n- ${problems.join("\n- ")}`,
    );
  }
}
