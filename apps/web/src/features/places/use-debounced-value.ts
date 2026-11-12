import { useEffect, useState } from "react";

import { DebouncedAction } from "@/features/places/location-search-logic";

/** Debounces a fast-changing value (keystrokes) by `delayMs` (≈250ms for search-as-you-type). */
export function useDebouncedValue<T>(value: T, delayMs = 250): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const gate = new DebouncedAction(delayMs);
    gate.schedule(() => setDebounced(value));
    return () => gate.cancel();
  }, [value, delayMs]);

  return debounced;
}
