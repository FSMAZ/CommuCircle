import { createHash, randomBytes, randomInt } from "crypto";
import * as argon2 from "argon2";
import { resolveOtpCode } from "./production-safety";

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 4,
} as const;

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(
  hash: string,
  password: string,
): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateOpaqueToken(): string {
  return randomBytes(48).toString("base64url");
}

export function generateOtp(): string {
  const fixed = resolveOtpCode();
  if (fixed) return fixed;
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashFingerprint(fingerprint: string): string {
  const salt = process.env.JWT_SECRET ?? "device-salt";
  return createHash("sha256").update(`${salt}:${fingerprint}`).digest("hex");
}

export function hashIp(ip: string | undefined): string | null {
  if (!ip) return null;
  const salt = process.env.JWT_SECRET ?? "ip-salt";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  const visible = local.slice(0, 1);
  return `${visible}***@${domain}`;
}

export function maskPhone(phone: string): string {
  if (phone.length < 6) return "***";
  return `${phone.slice(0, 3)}***${phone.slice(-3)}`;
}
