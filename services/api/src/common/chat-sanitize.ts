import { sanitizePlainText } from "./text-sanitize";

/** Strip markup and control chars, then cap length, before persisting chat text. */
export function sanitizeChatBody(raw: string, maxLen = 2000): string {
  return sanitizePlainText(raw).slice(0, maxLen);
}

/** Reject obvious injection patterns in user chat text. */
export function assertSafeChatBody(body: string): void {
  if (!body) return;
  const lower = body.toLowerCase();
  if (lower.includes("javascript:")) {
    throw new Error("INVALID_MESSAGE");
  }
  if (/<script/i.test(body)) {
    throw new Error("INVALID_MESSAGE");
  }
  if (/on\w+\s*=/i.test(body)) {
    throw new Error("INVALID_MESSAGE");
  }
}
