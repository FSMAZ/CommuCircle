export type EnvLike = Record<string, string | undefined>;

const PRIVATE_LAN_ORIGIN =
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/;

function allowlist(env: EnvLike): string[] {
  return (env.CORS_ORIGINS ?? "http://localhost:3000,http://localhost:3002")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

/**
 * Browser origins are allowlisted. Missing Origin (mobile, curl) is allowed
 * because CORS is a browser control. DEV_CORS_ANY never applies in production.
 */
export function isCorsOriginAllowed(
  origin: string | undefined,
  env: EnvLike = process.env,
): boolean {
  if (!origin) return true;
  if (allowlist(env).includes(origin)) return true;
  if (env.NODE_ENV === "production") return false;
  if (PRIVATE_LAN_ORIGIN.test(origin)) return true;
  return env.DEV_CORS_ANY === "true";
}
