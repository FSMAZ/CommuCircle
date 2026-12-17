import type { PlaceSuggestion, SelectedLocation } from "./types";

export function mergePlaceSuggestions(
  catalog: PlaceSuggestion[],
  remote: PlaceSuggestion[],
  limit = 12,
): PlaceSuggestion[] {
  const seen = new Set<string>();
  const merged: PlaceSuggestion[] = [];
  for (const item of [...catalog, ...remote]) {
    const key = item.label.toLowerCase().replace(/\s+/g, " ").trim();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
    if (merged.length >= limit) break;
  }
  return merged;
}

export function selectedFromDraft(input: {
  label?: string | null;
  lat?: number | null;
  lng?: number | null;
}): SelectedLocation | null {
  const label = input.label?.trim();
  if (!label) return null;
  return {
    label,
    lat: input.lat ?? undefined,
    lng: input.lng ?? undefined,
  };
}

export function selectedToPatch(location: SelectedLocation | null): {
  area?: string;
  lat?: number;
  lng?: number;
} {
  if (!location?.label.trim()) return {};
  const patch: { area?: string; lat?: number; lng?: number } = {
    area: location.label.trim(),
  };
  if (
    typeof location.lat === "number" &&
    typeof location.lng === "number" &&
    Number.isFinite(location.lat) &&
    Number.isFinite(location.lng)
  ) {
    patch.lat = location.lat;
    patch.lng = location.lng;
  }
  return patch;
}

export function suggestionToSelected(
  suggestion: PlaceSuggestion,
): SelectedLocation {
  return {
    label: suggestion.label,
    lat: suggestion.lat,
    lng: suggestion.lng,
    source: suggestion.source,
  };
}

export type DeviceLocationFailure =
  "unsupported" | "denied" | "unavailable" | "timeout";

export function deviceLocationErrorMessage(
  code: DeviceLocationFailure,
): string {
  switch (code) {
    case "unsupported":
      return "Location is not available on this device.";
    case "denied":
      return "Allow location access in your browser to use your live position.";
    case "timeout":
      return "Could not get your location in time. Try again or pick on the map.";
    default:
      return "Could not read your location. Try the map or search instead.";
  }
}

/** British and American spellings search as the same place name. */
export function foldPlaceQuery(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[–—−]/g, " ")
    .replace(/\bcentres\b/g, "center")
    .replace(/\bcentre\b/g, "center")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when a suggestion is the place the rider typed, not a loose nearby hit. */
export function suggestionMatchesQuery(label: string, query: string): boolean {
  const q = foldPlaceQuery(query);
  const name = foldPlaceQuery(label);
  if (q.length < 2 || name.length < 2) return false;
  if (name.includes(q)) return true;
  const tokens = q.split(" ").filter((token) => token.length >= 3);
  return tokens.length > 0 && tokens.every((token) => name.includes(token));
}

function mapGeolocationError(
  error: GeolocationPositionError,
): DeviceLocationFailure {
  if (error.code === error.PERMISSION_DENIED) return "denied";
  if (error.code === error.TIMEOUT) return "timeout";
  return "unavailable";
}

/** Read the device GPS position (requires browser permission). */
export function requestDeviceLocation(
  options?: PositionOptions,
): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("unsupported"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      (err) => {
        reject(new Error(mapGeolocationError(err)));
      },
      {
        enableHighAccuracy: true,
        timeout: 15_000,
        maximumAge: 60_000,
        ...options,
      },
    );
  });
}
