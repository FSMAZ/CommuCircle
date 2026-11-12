/**
 * Pure helpers for the location autocomplete: no React, no fetch, no
 * storage API assumed beyond the minimal shape used — trivially
 * unit-testable with plain Node (mirrors services/api/src/places/place-text.ts).
 */

/** Server rejects shorter queries; mirrors services/api geocoding.dto.ts. */
export const MIN_QUERY_LENGTH = 2;

export function shouldSearch(query: string): boolean {
  return query.trim().length >= MIN_QUERY_LENGTH;
}

/**
 * Resets a timer on every call so only the last action runs, after `delayMs`
 * of quiet. Used by the search box so a burst of keystrokes becomes one request.
 */
export class DebouncedAction {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly delayMs: number;

  constructor(delayMs: number) {
    this.delayMs = delayMs;
  }

  schedule(action: () => void) {
    this.cancel();
    this.timer = setTimeout(() => {
      this.timer = null;
      action();
    }, this.delayMs);
  }

  cancel() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
}

/**
 * Each new search aborts the previous one. The autocomplete uses this so a
 * slower response for an old query cannot overwrite a newer one.
 */
export class SearchGeneration {
  private controller: AbortController | null = null;

  next(): AbortSignal {
    this.controller?.abort();
    this.controller = new AbortController();
    return this.controller.signal;
  }
}

export type NavKey = "ArrowDown" | "ArrowUp" | "Home" | "End";

/**
 * Next highlighted row for a listbox-style combobox. `current = -1` means
 * nothing highlighted yet. Wraps at both ends; a 0-length list always
 * returns -1.
 */
export function nextActiveIndex(current: number, itemCount: number, key: NavKey): number {
  if (itemCount <= 0) return -1;
  switch (key) {
    case "ArrowDown":
      return current < 0 ? 0 : (current + 1) % itemCount;
    case "ArrowUp":
      return current < 0 ? itemCount - 1 : (current - 1 + itemCount) % itemCount;
    case "Home":
      return 0;
    case "End":
      return itemCount - 1;
  }
}

type MinimalStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

/** Reads a per-device recent-selections list; never throws (private mode, quota, …). */
export function loadRecent<T>(storage: MinimalStorage, storageKey: string): T[] {
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

/**
 * Prepends `item`, de-duplicates by `matchId`, and caps the list at `max`.
 * Returns the previous list unchanged if storage can't be written to.
 */
export function pushRecent<T>(
  storage: MinimalStorage,
  storageKey: string,
  item: T,
  matchId: (a: T, b: T) => boolean,
  max = 5,
): T[] {
  const existing = loadRecent<T>(storage, storageKey);
  const next = [item, ...existing.filter((e) => !matchId(e, item))].slice(0, max);
  try {
    storage.setItem(storageKey, JSON.stringify(next));
  } catch {
    return existing;
  }
  return next;
}
