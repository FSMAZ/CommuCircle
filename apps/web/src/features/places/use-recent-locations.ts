import { useCallback, useEffect, useState } from "react";

import { loadRecent, pushRecent } from "@/features/places/location-search-logic";
import type { LocationCandidate } from "@/features/places/types";

const RECENT_MAX = 5;

function storageKeyFor(scope: string) {
  return `commucircle:recent-locations:${scope}`;
}

function sameCandidate(a: LocationCandidate, b: LocationCandidate) {
  if (a.placeId && b.placeId) return a.placeId === b.placeId;
  return Math.abs(a.lat - b.lat) < 1e-5 && Math.abs(a.lng - b.lng) < 1e-5;
}

/**
 * Per-device "recent selections" for one autocomplete instance (`scope`
 * keeps Home/Destination pickers independent). Browser-storage only — never
 * sent to the server, so it never becomes a cross-device location history.
 */
export function useRecentLocations(scope: string) {
  const [recent, setRecent] = useState<LocationCandidate[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setRecent(loadRecent<LocationCandidate>(window.localStorage, storageKeyFor(scope)));
  }, [scope]);

  const addRecent = useCallback(
    (candidate: LocationCandidate) => {
      if (typeof window === "undefined") return;
      setRecent(
        pushRecent(
          window.localStorage,
          storageKeyFor(scope),
          candidate,
          sameCandidate,
          RECENT_MAX,
        ),
      );
    },
    [scope],
  );

  return { recent, addRecent };
}
