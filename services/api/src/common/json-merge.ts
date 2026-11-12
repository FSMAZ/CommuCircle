type JsonRecord = Record<string, unknown>;

function isPlainObject(value: unknown): value is JsonRecord {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    !(value instanceof Date)
  );
}

/**
 * Deep-merge patch into existing JSON profile fields.
 * Omitted keys in patch are preserved from existing.
 * Arrays and primitives in patch replace the prior value at that key.
 */
export function deepMergeJson(
  existing: unknown,
  patch: Record<string, unknown>,
): JsonRecord {
  const base = isPlainObject(existing) ? { ...existing } : {};

  for (const [key, patchValue] of Object.entries(patch)) {
    if (patchValue === undefined) continue;

    const currentValue = base[key];
    if (isPlainObject(currentValue) && isPlainObject(patchValue)) {
      base[key] = deepMergeJson(currentValue, patchValue);
      continue;
    }

    base[key] = patchValue;
  }

  return base;
}
