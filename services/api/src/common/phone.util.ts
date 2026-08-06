/** Normalize common local phone inputs into E.164 where possible. */
export function normalizePhoneE164(raw: string): string {
  let s = raw.trim().replace(/[\s()-]/g, "");

  // 00XXXXXXXX → +XXXXXXXX
  if (s.startsWith("00")) {
    s = `+${s.slice(2)}`;
  }

  // Pakistan local mobile: 03XXXXXXXXX → +923XXXXXXXXX
  if (/^0\d{10}$/.test(s)) {
    s = `+92${s.slice(1)}`;
  }

  // 923XXXXXXXXX → +923XXXXXXXXX
  if (/^92\d{10}$/.test(s)) {
    s = `+${s}`;
  }

  // Already +… or other international digits with +
  return s;
}

export function isValidE164(phone: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(phone);
}
