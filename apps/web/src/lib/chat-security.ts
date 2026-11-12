const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Strip control chars while typing (preserves trailing spaces). */
export function sanitizeChatInput(raw: string, maxLen = 2000): string {
  return raw.replace(CONTROL_CHARS, "").slice(0, maxLen);
}

/** Strip control chars and cap length before chat send/display. */
export function sanitizeChatBody(raw: string, maxLen = 2000): string {
  return sanitizeChatInput(raw, maxLen).trim();
}

/** Block obvious injection patterns in user chat text. */
export function isSafeChatBody(body: string): boolean {
  if (!body.trim()) return false;
  const lower = body.toLowerCase();
  if (lower.includes("javascript:")) return false;
  if (/<script/i.test(body)) return false;
  if (/on\w+\s*=/i.test(body)) return false;
  return true;
}
