const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Plain-text field cleaner. Removes control characters and HTML so stored
 * names and messages cannot carry markup. Does not change passwords.
 */
export function sanitizePlainText(value: string): string {
  return value
    .replace(CONTROL_CHARS, "")
    .replace(/<[^>]*>/g, "")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Display names shown to other members. Falls back when markup was the whole value. */
export function sanitizeDisplayName(value: string, maxLen = 40): string {
  const clean = sanitizePlainText(value).slice(0, maxLen);
  return clean.length >= 2 ? clean : "Member";
}
