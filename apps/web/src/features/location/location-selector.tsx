"use client";

import dynamic from "next/dynamic";
import { MapPin, Search, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { suggestionMatchesQuery } from "@/features/location/location-core";
import {
  mergePlaceSuggestions,
  searchLocalPlaces,
  searchRemotePlaces,
} from "@/features/location/location-utils";
import {
  buildSuggestGroups,
  flattenSuggestGroups,
  shouldExpandArea,
  type SuggestRow,
} from "@/features/location/place-library";
import { PlaceSuggestMenu } from "@/features/location/place-suggest-menu";
import { usePlaceLibrary } from "@/features/location/use-place-library";
import type {
  PlaceSuggestion,
  SelectedLocation,
} from "@/features/location/types";

const LocationMap = dynamic(
  () =>
    import("@/features/location/location-map").then((mod) => mod.LocationMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[220px] items-center justify-center rounded-[16px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] text-[13px] text-[var(--color-fg-muted)]">
        Loading map…
      </div>
    ),
  },
);

const inputClass =
  "h-12 w-full rounded-[14px] bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] pl-10 pr-10 text-[15px] text-[var(--color-fg)] outline-none placeholder:text-[var(--color-fg-muted)] focus:shadow-[0_0_0_1.5px_var(--color-brand)]";

type LocationSelectorProps = {
  id: string;
  label: string;
  value: SelectedLocation | null;
  onChange: (value: SelectedLocation | null) => void;
  placeholder?: string;
  autoFocus?: boolean;
  /** Hide the per-field mini-map (use a shared route map instead). */
  hideMap?: boolean;
  /** Lock suggestions to one city (e.g. karachi). Defaults to karachi. */
  cityId?: string | null;
};

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

export function LocationSelector({
  id,
  label,
  value,
  onChange,
  placeholder = "Search area, landmark, or city in Pakistan",
  autoFocus = false,
  hideMap = false,
  cityId = "karachi",
}: LocationSelectorProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(value?.label ?? "");
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [remoteBusy, setRemoteBusy] = useState(false);
  const [remoteError, setRemoteError] = useState<string | null>(null);
  const [remoteSuggestions, setRemoteSuggestions] = useState<PlaceSuggestion[]>(
    [],
  );
  const { library, recent, savePlace, saveLabel, forgetPlace, rememberPlace } =
    usePlaceLibrary();

  const debouncedQuery = useDebouncedValue(query, 450);

  useEffect(() => {
    setQuery(value?.label ?? "");
  }, [value?.label]);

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

  const lockedCityId = cityId?.trim() || "karachi";

  const localSuggestions = useMemo(() => {
    const q = query.trim();
    if (q.length < 1) return [];
    return searchLocalPlaces(q, 8, { cityId: lockedCityId });
  }, [lockedCityId, query]);

  useEffect(() => {
    const q = debouncedQuery.trim();
    if (q.length < 3) {
      setRemoteSuggestions([]);
      setRemoteError(null);
      setRemoteBusy(false);
      return;
    }

    let cancelled = false;
    setRemoteBusy(true);
    setRemoteError(null);
    void searchRemotePlaces(q, 12, { cityId: lockedCityId })
      .then((results) => {
        if (cancelled) return;
        setRemoteSuggestions(results ?? []);
        if (!results?.length) {
          setRemoteError(
            "No online matches. Try the local list or drop a pin on the map.",
          );
        }
        if (!results || !shouldExpandArea(q)) return;
        return searchRemotePlaces(q, 8, {
          parts: "numbered",
          cityId: lockedCityId,
        }).then((extra) => {
          if (!cancelled && extra?.length) {
            setRemoteSuggestions((current) =>
              mergePlaceSuggestions(extra, current, 16),
            );
            setRemoteError(null);
          }
        });
      })
      .catch(() => {
        if (cancelled) return;
        setRemoteSuggestions([]);
        setRemoteError(
          "Online search is unavailable. Local suggestions still work.",
        );
      })
      .finally(() => {
        if (!cancelled) setRemoteBusy(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, lockedCityId]);

  useEffect(() => {
    const text = value?.label?.trim() ?? "";
    if (!text) return;
    if (typeof value?.lat === "number" && typeof value?.lng === "number")
      return;
    const pool = mergePlaceSuggestions(localSuggestions, remoteSuggestions, 16);
    const match = pool.find((row) => suggestionMatchesQuery(row.label, text));
    if (!match) return;
    onChange({
      label: match.label,
      lat: match.lat,
      lng: match.lng,
      source: match.source,
    });
  }, [localSuggestions, onChange, remoteSuggestions, value]);

  const suggestions = useMemo(() => {
    const q = query.trim();
    const wantsExactPlace =
      /\d/.test(q) ||
      /\b(no|number|house|plot|street|st|gali|lane|sector|block|road)\b/i.test(
        q,
      );
    const remote = remoteSuggestions ?? [];
    const areaFirst = wantsExactPlace || shouldExpandArea(q);
    return mergePlaceSuggestions(
      areaFirst ? remote : localSuggestions,
      areaFirst ? localSuggestions : remote,
      16,
    );
  }, [localSuggestions, query, remoteSuggestions]);

  const groups = useMemo(
    () =>
      buildSuggestGroups({
        query: query.trim(),
        places: suggestions,
        library,
        recent,
      }),
    [library, query, recent, suggestions],
  );
  const flat = useMemo(() => flattenSuggestGroups(groups), [groups]);

  const commitRow = useCallback(
    (row: SuggestRow) => {
      onChange({
        label: row.label,
        lat: row.lat ?? undefined,
        lng: row.lng ?? undefined,
        source:
          row.id.startsWith("pin:") ||
          row.id.startsWith("recent:") ||
          row.id.startsWith("label:")
            ? "catalog"
            : "nominatim",
      });
      if (row.lat != null && row.lng != null) {
        rememberPlace({ label: row.label, lat: row.lat, lng: row.lng });
      }
      setQuery(row.label);
      setOpen(false);
    },
    [onChange, rememberPlace],
  );

  const commitTextOnly = useCallback(() => {
    const text = query.trim();
    if (text.length < 2) return;
    onChange({
      label: text,
      source: value?.source,
      lat: value?.lat,
      lng: value?.lng,
    });
    setOpen(false);
  }, [onChange, query, value?.lat, value?.lng, value?.source]);

  const onMapPick = useCallback(
    (lat: number, lng: number) => {
      onChange({
        label: value?.label?.trim() || query.trim() || "Selected on map",
        lat,
        lng,
        source: "map",
      });
    },
    [onChange, query, value?.label],
  );

  return (
    <div ref={rootRef} className="flex flex-col gap-3">
      <label
        htmlFor={id}
        className="text-[12px] font-semibold text-[var(--color-fg-muted)]"
      >
        {label}
      </label>

      <div ref={anchorRef} className="relative z-[100]">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[var(--color-fg-muted)]" />
        <input
          id={id}
          className={inputClass}
          value={query}
          autoFocus={autoFocus}
          placeholder={placeholder}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActiveIdx(0);
          }}
          onBlur={() => {
            window.setTimeout(() => {
              const text = query.trim();
              if (!text) {
                if (value?.label) onChange(null);
                return;
              }
              const match = flat.find(
                (row) =>
                  typeof row.lat === "number" &&
                  typeof row.lng === "number" &&
                  suggestionMatchesQuery(row.label, text),
              );
              if (match) {
                commitRow(match);
                return;
              }
              if (text !== (value?.label ?? "").trim()) {
                commitTextOnly();
              }
            }, 150);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOpen(true);
              setActiveIdx((idx) => Math.min(idx + 1, flat.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActiveIdx((idx) => Math.max(idx - 1, 0));
            } else if (event.key === "Enter") {
              event.preventDefault();
              const picked = flat[activeIdx];
              if (picked) commitRow(picked);
              else commitTextOnly();
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear location"
            className="absolute top-1/2 right-3 -translate-y-1/2 text-[var(--color-fg-muted)]"
            onClick={() => {
              setQuery("");
              onChange(null);
              setOpen(false);
            }}
          >
            <X className="size-4" />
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
            busyLabel="Searching Pakistan addresses…"
            emptyLabel={
              remoteError ??
              "Search an area or a full address, then save it as Home, Office, or another place."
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

      {value?.label ? (
        <div className="flex items-start gap-2 rounded-[14px] bg-[color-mix(in_srgb,var(--color-brand)_8%,transparent)] px-3.5 py-3 text-[13px] text-[var(--color-fg)]">
          <MapPin className="mt-0.5 size-4 shrink-0 text-[var(--color-brand)]" />
          <div>
            <p className="font-medium">{value.label}</p>
            {typeof value.lat === "number" && typeof value.lng === "number" ? (
              <p className="mt-0.5 text-[12px] text-[var(--color-fg-muted)]">
                {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
              </p>
            ) : (
              <p className="mt-0.5 text-[12px] text-[var(--color-fg-muted)]">
                Text saved. Pin on the map to add coordinates.
              </p>
            )}
          </div>
        </div>
      ) : null}

      {!hideMap ? (
        <>
          <LocationMap lat={value?.lat} lng={value?.lng} onPick={onMapPick} />
          <p className="text-[12px] text-[var(--color-fg-muted)]">
            Tap the map to refine your pin. Press Enter to keep a typed location
            without coordinates.
          </p>
        </>
      ) : null}
    </div>
  );
}
