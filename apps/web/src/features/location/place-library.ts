export type PlaceCategory = "home" | "office" | "school" | "family" | "other";

export const PLACE_CATEGORY_OPTIONS: Array<{
  id: PlaceCategory;
  label: string;
}> = [
  { id: "home", label: "Home" },
  { id: "office", label: "Office" },
  { id: "school", label: "School" },
  { id: "family", label: "Family" },
  { id: "other", label: "Other" },
];

export type LibraryPlace = {
  id: string;
  label: string;
  lat: number | null;
  lng: number | null;
  category: PlaceCategory;
};

export type PlaceLibrary = {
  home: LibraryPlace | null;
  office: LibraryPlace | null;
  more: LibraryPlace[];
};

export type RecentPlace = {
  id: string;
  label: string;
  lat: number;
  lng: number;
};

const LIBRARY_KEY = "commucircle.place-library.v1";
const RECENT_KEY = "commucircle.place-recent.v1";
const PLACE_EVENT = "commucircle-places";

export function emptyLibrary(): PlaceLibrary {
  return { home: null, office: null, more: [] };
}

export function placePinId(lat: number, lng: number): string {
  return `pin:${lat.toFixed(4)}:${lng.toFixed(4)}`;
}

export function categoryLabel(category: PlaceCategory): string {
  return (
    PLACE_CATEGORY_OPTIONS.find((option) => option.id === category)?.label ??
    "Saved"
  );
}

/** A single area name, such as Korangi, that should also list its numbered parts. */
export function shouldExpandArea(query: string): boolean {
  const q = query.trim();
  if (q.length < 4 || q.length > 24) return false;
  if (isSpecificAddress(q)) return false;
  return q.split(/\s+/).length === 1;
}

export function isSpecificAddress(query: string): boolean {
  const q = query.trim();
  if (!q) return false;
  return (
    /\d/.test(q) ||
    /\b(no|number|house|plot|street|st|gali|lane|sector|block|road|shop|flat)\b/i.test(
      q,
    )
  );
}

export function splitPlaceLabel(label: string): { title: string; detail: string } {
  const parts = label
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return {
    title: parts[0] ?? label,
    detail: parts.slice(1, 4).join(", "),
  };
}

function stripPlace(library: PlaceLibrary, id: string): PlaceLibrary {
  return {
    home: library.home?.id === id ? null : library.home,
    office: library.office?.id === id ? null : library.office,
    more: library.more.filter((place) => place.id !== id),
  };
}

export function labelPlaceId(label: string): string {
  return `label:${label.trim().toLowerCase()}`;
}

/** Remember typed words such as "b178 sec35A" before a map pin exists. */
export function saveLabelInLibrary(
  library: PlaceLibrary,
  label: string,
  category: PlaceCategory,
): PlaceLibrary {
  const place: LibraryPlace = {
    id: labelPlaceId(label),
    label: label.trim(),
    lat: null,
    lng: null,
    category,
  };
  const next = stripPlace(library, place.id);
  if (category === "home") return { ...next, home: place };
  if (category === "office") return { ...next, office: place };
  return { ...next, more: [place, ...next.more].slice(0, 16) };
}

export function saveInLibrary(
  library: PlaceLibrary,
  draft: { label: string; lat: number; lng: number },
  category: PlaceCategory,
): PlaceLibrary {
  const place: LibraryPlace = {
    id: placePinId(draft.lat, draft.lng),
    label: draft.label.trim(),
    lat: draft.lat,
    lng: draft.lng,
    category,
  };
  const next = stripPlace(library, place.id);
  if (category === "home") return { ...next, home: place };
  if (category === "office") return { ...next, office: place };
  return { ...next, more: [place, ...next.more].slice(0, 16) };
}

export function removeFromLibrary(library: PlaceLibrary, id: string): PlaceLibrary {
  return stripPlace(library, id);
}

export function listSaved(library: PlaceLibrary): LibraryPlace[] {
  return [library.home, library.office, ...library.more].filter(
    (place): place is LibraryPlace => place != null,
  );
}

export function savedMatching(library: PlaceLibrary, query: string): LibraryPlace[] {
  const q = query.trim().toLowerCase();
  const all = listSaved(library);
  if (!q) return all;
  return all.filter((place) => {
    const haystack = `${place.label} ${categoryLabel(place.category)}`.toLowerCase();
    return haystack.includes(q);
  });
}

export function categoryAt(
  library: PlaceLibrary,
  lat: number,
  lng: number,
): LibraryPlace | null {
  const id = placePinId(lat, lng);
  return listSaved(library).find((place) => place.id === id) ?? null;
}

export function rememberRecent(
  recent: RecentPlace[],
  draft: { label: string; lat: number; lng: number },
): RecentPlace[] {
  const place: RecentPlace = {
    id: placePinId(draft.lat, draft.lng),
    label: draft.label.trim(),
    lat: draft.lat,
    lng: draft.lng,
  };
  return [place, ...recent.filter((item) => item.id !== place.id)].slice(0, 8);
}

export type SuggestPlace = {
  id: string;
  label: string;
  lat: number;
  lng: number;
  subtitle?: string;
};

export type SuggestRow = {
  key: string;
  id: string;
  label: string;
  lat: number | null;
  lng: number | null;
  title: string;
  detail: string;
  category?: PlaceCategory;
  savedId?: string;
};

export type SuggestGroup = {
  title: string;
  rows: SuggestRow[];
};

function rowFromSaved(place: LibraryPlace): SuggestRow {
  const split = splitPlaceLabel(place.label);
  return {
    key: `saved:${place.id}`,
    id: place.id,
    label: place.label,
    lat: place.lat,
    lng: place.lng,
    title: split.title,
    detail:
      place.lat == null
        ? "Remembered · drop a pin on the map"
        : split.detail || categoryLabel(place.category),
    category: place.category,
    savedId: place.id,
  };
}

function rowFromPlace(place: SuggestPlace, saved: LibraryPlace | null): SuggestRow {
  const split = splitPlaceLabel(place.label);
  return {
    key: place.id,
    id: place.id,
    label: place.label,
    lat: place.lat,
    lng: place.lng,
    title: split.title,
    detail: saved ? categoryLabel(saved.category) : split.detail || place.subtitle || "",
    category: saved?.category,
    savedId: saved?.id,
  };
}

function isNumberedArea(query: string, label: string): boolean {
  const title = splitPlaceLabel(label).title.toLowerCase();
  const q = query.trim().toLowerCase();
  return Boolean(q) && title.includes(q) && /\d/.test(title);
}

function samePin(
  lat: number | null,
  lng: number | null,
  otherLat: number,
  otherLng: number,
): boolean {
  if (lat == null || lng == null) return false;
  return placePinId(lat, lng) === placePinId(otherLat, otherLng);
}

export function buildSuggestGroups(input: {
  query: string;
  places: SuggestPlace[];
  library: PlaceLibrary;
  recent: RecentPlace[];
}): SuggestGroup[] {
  const query = input.query.trim();
  const saved = savedMatching(input.library, query);
  const savedRows = saved.map(rowFromSaved);
  const savedPins = new Set(saved.map((place) => place.id));

  if (!query) {
    const recentRows = input.recent
      .filter((place) => !savedPins.has(place.id))
      .slice(0, 5)
      .map((place) =>
        rowFromPlace(
          { id: `recent:${place.id}`, label: place.label, lat: place.lat, lng: place.lng },
          null,
        ),
      );
    const groups: SuggestGroup[] = [];
    if (savedRows.length) groups.push({ title: "Your places", rows: savedRows });
    if (recentRows.length) groups.push({ title: "Recent", rows: recentRows });
    return groups;
  }

  const fresh = input.places.filter(
    (place) => !saved.some((item) => samePin(item.lat, item.lng, place.lat, place.lng)),
  );
  const groups: SuggestGroup[] = [];
  if (savedRows.length) groups.push({ title: "Saved", rows: savedRows });

  if (!isSpecificAddress(query)) {
    const areas = fresh
      .filter((place) => isNumberedArea(query, place.label))
      .sort((a, b) => {
        const numberOf = (label: string) => {
          const match = splitPlaceLabel(label).title.match(/\d+/);
          return match ? Number(match[0]) : 9000;
        };
        return numberOf(a.label) - numberOf(b.label) || a.label.localeCompare(b.label);
      });
    const rest = fresh.filter((place) => !isNumberedArea(query, place.label));
    if (areas.length) {
      groups.push({
        title: "Areas",
        rows: areas.map((place) => rowFromPlace(place, categoryAt(input.library, place.lat, place.lng))),
      });
    }
    if (rest.length) {
      groups.push({
        title: "Places",
        rows: rest.map((place) => rowFromPlace(place, categoryAt(input.library, place.lat, place.lng))),
      });
    }
    return groups;
  }

  if (fresh.length) {
    groups.push({
      title: "Nearby options",
      rows: fresh.map((place) =>
        rowFromPlace(place, categoryAt(input.library, place.lat, place.lng)),
      ),
    });
  }
  return groups;
}

export function flattenSuggestGroups(groups: SuggestGroup[]): SuggestRow[] {
  return groups.flatMap((group) => group.rows);
}

function readJson(key: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function isPlace(value: unknown): value is LibraryPlace {
  if (!value || typeof value !== "object") return false;
  const place = value as LibraryPlace;
  return (
    typeof place.id === "string" &&
    typeof place.label === "string" &&
    (place.lat == null || typeof place.lat === "number") &&
    (place.lng == null || typeof place.lng === "number") &&
    (place.lat == null) === (place.lng == null) &&
    PLACE_CATEGORY_OPTIONS.some((option) => option.id === place.category)
  );
}

export function readPlaceLibrary(): PlaceLibrary {
  const parsed = readJson(LIBRARY_KEY) as PlaceLibrary | null;
  if (!parsed || typeof parsed !== "object") return emptyLibrary();
  return {
    home: isPlace(parsed.home) ? parsed.home : null,
    office: isPlace(parsed.office) ? parsed.office : null,
    more: Array.isArray(parsed.more) ? parsed.more.filter(isPlace).slice(0, 16) : [],
  };
}

export function readRecentPlaces(): RecentPlace[] {
  const parsed = readJson(RECENT_KEY);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter(
      (place): place is RecentPlace =>
        Boolean(place) &&
        typeof place.id === "string" &&
        typeof place.label === "string" &&
        typeof place.lat === "number" &&
        typeof place.lng === "number",
    )
    .slice(0, 8);
}

function notifyPlaces() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PLACE_EVENT));
}

export function writePlaceLibrary(library: PlaceLibrary) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(library));
  notifyPlaces();
}

export function writeRecentPlaces(recent: RecentPlace[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, 8)));
  notifyPlaces();
}

export const PLACE_LIBRARY_EVENT = PLACE_EVENT;
