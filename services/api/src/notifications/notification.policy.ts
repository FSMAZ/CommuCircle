import {
  MANDATORY_NOTIFICATION_TYPES,
  preferenceBucket,
  type NotificationCategory,
  type NotificationEventType,
  type PreferenceCategory,
} from "./notification.types";

export type PreferenceState = {
  notificationsEnabled: boolean;
  categories: Partial<Record<PreferenceCategory, boolean>>;
};

export function parseCategoryPrefs(raw: unknown): PreferenceState["categories"] {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  const out: PreferenceState["categories"] = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === "boolean") {
      out[key as PreferenceCategory] = value;
    }
  }
  return out;
}

export function allowsPush(
  type: NotificationEventType,
  category: NotificationCategory,
  prefs: PreferenceState,
): boolean {
  if (MANDATORY_NOTIFICATION_TYPES.has(type)) {
    return true;
  }
  if (!prefs.notificationsEnabled) {
    return false;
  }
  const bucket = preferenceBucket(category);
  if (prefs.categories[bucket] === false) {
    return false;
  }
  return true;
}
