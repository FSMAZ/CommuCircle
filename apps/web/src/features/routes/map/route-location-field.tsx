"use client";

import {
  Briefcase,
  GraduationCap,
  GripVertical,
  House,
  MapPin,
  Search,
  Star,
  Users,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { nearestCity, type CityId } from "@/features/onboarding/pakistan-geo";
import {
  mergePlaceSuggestions,
  searchLocalPlaces,
  searchRemotePlaces,
} from "@/features/location/location-utils";
import {
  buildSuggestGroups,
  categoryAt,
  categoryLabel,
  flattenSuggestGroups,
  PLACE_CATEGORY_OPTIONS,
  shouldExpandArea,
  type PlaceCategory,
  type SuggestRow,
} from "@/features/location/place-library";
import { PlaceSuggestMenu } from "@/features/location/place-suggest-menu";
import { usePlaceLibrary } from "@/features/location/use-place-library";
import { searchCorridorPlaces } from "@/features/geo/corridor-boarding";
import type { PlaceSuggestion } from "@/features/location/types";
import type { PlacePoint } from "@/features/routes/types";

/** Temporarily off on live — flip true to bring back "Save this address". */
const SAVE_ADDRESS_ENABLED = false;

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

export function suggestionToPlacePoint(
  suggestion: PlaceSuggestion,
): PlacePoint {
  return {
    address: suggestion.label,
    lat: suggestion.lat,
    lng: suggestion.lng,
    placeId:
      suggestion.source === "nominatim" || suggestion.source === "catalog"
        ? suggestion.id
        : null,
    radiusMeters: 250,
    arrivalTime: null,
  };
}

type RouteLocationFieldProps = {
  id: string;
  label: string;
  value: PlacePoint | null;
  placeholder?: string;
  sharedCityId?: CityId | null;
  pickActive?: boolean;
  dragHandle?: boolean;
  onDragStart?: () => void;
  onDragOver?: (event: React.DragEvent) => void;
  onDrop?: () => void;
  onChange: (place: PlacePoint) => void;
  onPickOnMap?: () => void;
  onRemove?: () => void;
  /** Drop this point so the route leaves the map at once. */
  onClear?: () => void;
  /** Home / Office / School save. Start and destination only. */
  showSave?: boolean;
};

const inputBase =
  "h-11 min-h-[44px] min-w-0 w-full rounded-[12px] bg-[var(--color-bg-elevated)] ring-1 ring-[var(--color-border)] pl-9 text-[16px] text-[var(--color-fg)] outline-none placeholder:text-[var(--color-fg-muted)] focus:ring-2 focus:ring-[var(--cc-color-3)] sm:text-[14px]";

export function RouteLocationField({
  id,
  label,
  value,
  placeholder = "Search address, area, or city…",
  sharedCityId = null,
  pickActive = false,
  dragHandle = false,
  onDragStart,
  onDragOver,
  onDrop,
  onChange,
  onPickOnMap,
  onRemove,
  onClear,
  showSave = false,
}: RouteLocationFieldProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(value?.address ?? "");
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [remoteBusy, setRemoteBusy] = useState(false);
  const [remoteSuggestions, setRemoteSuggestions] = useState<PlaceSuggestion[]>(
    [],
  );
  const { library, recent, savePlace, saveLabel, forgetPlace, rememberPlace } =
    usePlaceLibrary();

  const debouncedQuery = useDebouncedValue(query, 400);
  const selectedAddress = value?.address;

  useEffect(() => {
    setQuery(value?.address ?? "");
  }, [value?.address]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (target instanceof Element && target.closest("[data-place-suggest]"))
        return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const localSuggestions = useMemo(() => {
    const catalog = searchLocalPlaces(
      debouncedQuery,
      debouncedQuery.trim() ? 12 : 8,
      {
        cityId: sharedCityId,
      },
    );
    const corridor = searchCorridorPlaces(debouncedQuery, 6);
    const seen = new Set<string>();
    return [...corridor, ...catalog].filter((s) => {
      const key = s.label.toLowerCase();
      if (seen.has(key)) return false;
      if (sharedCityId && nearestCity(s.lat, s.lng)?.id !== sharedCityId) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }, [debouncedQuery, sharedCityId]);

  useEffect(() => {
    const q = debouncedQuery.trim();
    if (q.length < 2) {
      setRemoteSuggestions([]);
      setRemoteBusy(false);
      return;
    }
    // The field is just showing a place already picked: don't spend a search
    // (and the rate limit) until the person opens or edits it.
    if (!open && q === (selectedAddress ?? "").trim()) return;

    let cancelled = false;
    setRemoteBusy(true);
    void searchRemotePlaces(q, 12, { cityId: sharedCityId ?? "karachi" })
      .then((results) => {
        if (!cancelled && results) setRemoteSuggestions(results);
        if (cancelled || !results || !shouldExpandArea(q)) return;
        return searchRemotePlaces(q, 8, {
          parts: "numbered",
          cityId: sharedCityId ?? "karachi",
        }).then((extra) => {
          if (!cancelled && extra?.length) {
            setRemoteSuggestions((current) =>
              mergePlaceSuggestions(extra, current, 16),
            );
          }
        });
      })
      .finally(() => {
        if (!cancelled) setRemoteBusy(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, sharedCityId, open, selectedAddress]);

  const suggestions = useMemo(() => {
    const remote = sharedCityId
      ? remoteSuggestions.filter(
          (place) => nearestCity(place.lat, place.lng)?.id === sharedCityId,
        )
      : remoteSuggestions;
    const q = debouncedQuery.trim();
    const wantsExactPlace =
      /\d/.test(q) ||
      /\b(no|number|house|plot|street|st|gali|lane|sector|block|road)\b/i.test(
        q,
      );
    const areaFirst = wantsExactPlace || shouldExpandArea(q);
    return mergePlaceSuggestions(
      areaFirst ? remote : localSuggestions,
      areaFirst ? localSuggestions : remote,
      16,
    );
  }, [debouncedQuery, localSuggestions, remoteSuggestions, sharedCityId]);

  const inCity = useCallback(
    (lat: number, lng: number) => {
      if (!sharedCityId) return true;
      return nearestCity(lat, lng)?.id === sharedCityId;
    },
    [sharedCityId],
  );

  const groups = useMemo(() => {
    const cityLibrary = {
      home:
        library.home &&
        (library.home.lat == null ||
          library.home.lng == null ||
          inCity(library.home.lat, library.home.lng))
          ? library.home
          : null,
      office:
        library.office &&
        (library.office.lat == null ||
          library.office.lng == null ||
          inCity(library.office.lat, library.office.lng))
          ? library.office
          : null,
      more: library.more.filter(
        (place) =>
          place.lat == null ||
          place.lng == null ||
          inCity(place.lat, place.lng),
      ),
    };
    return buildSuggestGroups({
      query: debouncedQuery.trim(),
      places: suggestions,
      library: cityLibrary,
      recent: recent.filter(
        (place) =>
          place.lat == null ||
          place.lng == null ||
          inCity(place.lat, place.lng),
      ),
    });
  }, [debouncedQuery, inCity, library, recent, suggestions]);

  const flat = useMemo(() => flattenSuggestGroups(groups), [groups]);

  const commitRow = useCallback(
    (row: SuggestRow) => {
      if (row.lat == null || row.lng == null) {
        setQuery(row.label);
        setOpen(false);
        return;
      }
      onChange({
        address: row.label,
        lat: row.lat,
        lng: row.lng,
        placeId:
          row.id.startsWith("pin:") || row.id.startsWith("recent:")
            ? null
            : row.id,
        radiusMeters: 250,
        arrivalTime: null,
      });
      rememberPlace({ label: row.label, lat: row.lat, lng: row.lng });
      setQuery(row.label);
      setOpen(false);
    },
    [onChange, rememberPlace],
  );

  return (
    <div
      ref={rootRef}
      className="relative"
      onDragOver={onDragOver}
      onDrop={(event) => {
        event.preventDefault();
        onDrop?.();
      }}
    >
      <label
        htmlFor={id}
        className="mb-1 block text-[10px] font-semibold tracking-[0.14em] text-[var(--color-brand)] uppercase"
      >
        {label}
      </label>
      <div className="flex items-center gap-2">
        {dragHandle ? (
          <button
            type="button"
            draggable
            onDragStart={onDragStart}
            className="flex size-9 shrink-0 cursor-grab items-center justify-center rounded-[10px] bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] text-[var(--color-fg-muted)] active:cursor-grabbing"
            aria-label="Drag to reorder"
          >
            <GripVertical className="size-4" />
          </button>
        ) : null}

        <div ref={anchorRef} className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[var(--color-fg-muted)]"
            aria-hidden
          />
          <input
            id={id}
            type="search"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            value={query}
            placeholder={placeholder}
            autoComplete="off"
            className={[
              inputBase,
              onRemove ? "pr-3" : query ? "pr-9" : "pr-3",
            ].join(" ")}
            onFocus={() => {
              setOpen(true);
              setActiveIdx(0);
            }}
            onChange={(event) => {
              const next = event.target.value;
              setQuery(next);
              setOpen(true);
              setActiveIdx(0);
              if (!next.trim() && value) onClear?.();
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setOpen(true);
                setActiveIdx((idx) =>
                  Math.min(idx + 1, Math.max(flat.length - 1, 0)),
                );
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActiveIdx((idx) => Math.max(idx - 1, 0));
              } else if (event.key === "Enter") {
                event.preventDefault();
                const picked = flat[activeIdx];
                if (picked) commitRow(picked);
              } else if (event.key === "Escape") {
                setOpen(false);
              }
            }}
          />
          {query && !onRemove ? (
            <button
              type="button"
              aria-label="Clear"
              className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-[var(--color-fg-muted)] hover:bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)]"
              onClick={() => {
                setQuery("");
                setOpen(false);
                if (value) onClear?.();
              }}
            >
              <X className="size-3.5" />
            </button>
          ) : null}

          {open ? (
            <PlaceSuggestMenu
              listId={listId}
              anchorRef={anchorRef}
              query={query}
              groups={groups}
              flat={flat}
              activeIdx={activeIdx}
              busy={remoteBusy}
              busyLabel={
                sharedCityId
                  ? "Searching places in this city…"
                  : "Searching Pakistan addresses…"
              }
              emptyLabel={
                sharedCityId && debouncedQuery.trim().length >= 2
                  ? "No places in this city match that search."
                  : "Search an area or a full address, then save it as Home, Office, or another place."
              }
              onActive={setActiveIdx}
              onSelect={commitRow}
              onSave={(row, category) => {
                if (row.lat == null || row.lng == null) {
                  saveLabel(row.label, category);
                  return;
                }
                savePlace(
                  { label: row.label, lat: row.lat, lng: row.lng },
                  category,
                );
              }}
              onSaveCategory={(category) => {
                if (readyPin(value) && query.trim() === value.address.trim()) {
                  savePlace(
                    { label: value.address, lat: value.lat, lng: value.lng },
                    category,
                  );
                  return;
                }
                const row = flat[activeIdx] ?? flat[0];
                if (row && row.lat != null && row.lng != null) {
                  savePlace(
                    { label: row.label, lat: row.lat, lng: row.lng },
                    category,
                  );
                  return;
                }
                const text = query.trim();
                if (text.length >= 2) saveLabel(text, category);
              }}
              onForget={forgetPlace}
            />
          ) : null}
        </div>

        {onPickOnMap || onRemove ? (
          <div className="flex shrink-0 items-center gap-1">
            {onPickOnMap ? (
              <button
                type="button"
                aria-label="Pick on map"
                aria-pressed={pickActive}
                onClick={onPickOnMap}
                className={[
                  "flex size-9 items-center justify-center rounded-[10px] border transition",
                  pickActive
                    ? "border-[var(--color-brand)] bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] text-[var(--color-brand)]"
                    : "border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] text-[var(--color-fg-muted)]",
                ].join(" ")}
              >
                <MapPin className="size-4" strokeWidth={2.2} />
              </button>
            ) : null}
            {onRemove ? (
              <button
                type="button"
                aria-label="Remove stop"
                onClick={onRemove}
                className="flex size-9 items-center justify-center rounded-[10px] bg-[color-mix(in_srgb,var(--color-danger)_10%,transparent)] text-[var(--color-danger)]"
              >
                <X className="size-4" strokeWidth={2.2} />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      {/* Hidden for now — re-enable by setting SAVE_ADDRESS_ENABLED true + showSave on Start/End */}
      {SAVE_ADDRESS_ENABLED && showSave && readyPin(value) && !open ? (
        <PinCategoryBar
          saved={categoryAt(library, value.lat, value.lng)?.category ?? null}
          onSave={(category) =>
            savePlace(
              { label: value.address, lat: value.lat, lng: value.lng },
              category,
            )
          }
        />
      ) : null}
    </div>
  );
}

const CATEGORY_ICONS = {
  home: House,
  office: Briefcase,
  school: GraduationCap,
  family: Users,
  other: Star,
} as const;

function readyPin(value: PlacePoint | null): value is PlacePoint {
  if (!value) return false;
  const address = value.address.trim();
  if (address.length < 2) return false;
  if (
    /finding this address|snapping to road|outside this city/i.test(address)
  ) {
    return false;
  }
  return Number.isFinite(value.lat) && Number.isFinite(value.lng);
}

function PinCategoryBar({
  saved,
  onSave,
}: {
  saved: PlaceCategory | null;
  onSave: (category: PlaceCategory) => void;
}) {
  return (
    <div className="mt-2">
      <p className="px-0.5 pb-1 text-[10px] font-semibold tracking-[0.14em] text-[var(--color-fg-muted)] uppercase">
        {saved ? `Saved as ${categoryLabel(saved)}` : "Save this address"}
      </p>
      <div className="flex gap-1">
        {PLACE_CATEGORY_OPTIONS.map((option) => {
          const Icon = CATEGORY_ICONS[option.id];
          const active = saved === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-label={`Save as ${option.label}`}
              aria-pressed={active}
              onClick={() => onSave(option.id)}
              className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-[12px] px-0.5 py-1 text-[10px] font-semibold text-[var(--color-fg)] hover:bg-[color-mix(in_srgb,var(--color-brand)_8%,transparent)]"
            >
              <span
                className={[
                  "flex size-8 items-center justify-center rounded-full",
                  active
                    ? "bg-[var(--color-brand)] text-white"
                    : "bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] text-[var(--color-brand)]",
                ].join(" ")}
              >
                <Icon className="size-4" aria-hidden />
              </span>
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
