"use client";

import { Loader2, MapPinned, Search, X } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";

import { useGeocodeSearch } from "@/features/places/geocoding-api";
import { geocodeItemToCandidate } from "@/features/places/location-candidate";
import {
  nextActiveIndex,
  shouldSearch,
  type NavKey,
} from "@/features/places/location-search-logic";
import { PLACE_CATEGORY_LABELS, type LocationCandidate, type PlaceCategory } from "@/features/places/types";
import { useDebouncedValue } from "@/features/places/use-debounced-value";
import { useRecentLocations } from "@/features/places/use-recent-locations";

const NAV_KEYS = new Set<NavKey>(["ArrowDown", "ArrowUp", "Home", "End"]);

export type LocationAutocompleteProps = {
  id: string;
  label: string;
  placeholder?: string;
  /** Independent "recent selections" per picker instance (Home vs Destination). */
  scope: string;
  /** Biases + bounds the search to a city id (e.g. "karachi"). */
  city?: string;
  near?: { lat: number; lng: number; radiusM: number };
  /** Currently committed place, shown as a preview chip. */
  selected?: LocationCandidate | null;
  onSelect: (candidate: LocationCandidate) => void;
  onClear?: () => void;
  /** Shows a "Pin exact spot on the map" row when the map is available. */
  onRequestMapPin?: () => void;
};

const inputClass =
  "h-11 w-full rounded-[14px] bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] pl-9 pr-9 text-[14px] text-[var(--color-fg)] outline-none focus:shadow-[0_0_0_1.5px_var(--color-brand)]";

export function LocationAutocomplete({
  id,
  label,
  placeholder = "Search a place, landmark, or address…",
  scope,
  city,
  near,
  selected = null,
  onSelect,
  onClear,
  onRequestMapPin,
}: LocationAutocompleteProps) {
  const listId = useId();
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const debounced = useDebouncedValue(query, 250);
  const { recent, addRecent } = useRecentLocations(scope);

  const searching = shouldSearch(debounced);
  const { data, isFetching } = useGeocodeSearch(
    { q: debounced, city, near, limit: 8 },
    open && searching,
  );

  const items: LocationCandidate[] = searching
    ? (data?.items ?? []).map(geocodeItemToCandidate)
    : recent;

  function commit(candidate: LocationCandidate) {
    onSelect(candidate);
    addRecent(candidate);
    setQuery("");
    setActiveIndex(-1);
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (NAV_KEYS.has(event.key as NavKey)) {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      setActiveIndex((current) =>
        nextActiveIndex(current, items.length, event.key as NavKey),
      );
      return;
    }
    if (event.key === "Enter") {
      if (open && activeIndex >= 0 && items[activeIndex]) {
        event.preventDefault();
        commit(items[activeIndex]);
      }
      return;
    }
    if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        setOpen(false);
        setActiveIndex(-1);
      }
    }
  }

  function cancelBlurClose() {
    if (blurTimer.current) {
      clearTimeout(blurTimer.current);
      blurTimer.current = null;
    }
  }

  function scheduleBlurClose() {
    cancelBlurClose();
    // Lets a mousedown on a suggestion register before the listbox unmounts.
    blurTimer.current = setTimeout(() => setOpen(false), 120);
  }

  const showRecentHeader = !searching && items.length > 0;
  const showEmpty = searching && !isFetching && items.length === 0;

  return (
    <div className="flex flex-col gap-1.5">
      {/* Visible section heading is the caller's job (matches the rest of
          this picker's convention of sr-only field labels). */}
      <label htmlFor={id} className="sr-only">
        {label}
      </label>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--color-fg-muted)]" />
        <input
          id={id}
          type="text"
          inputMode="search"
          autoComplete="off"
          dir="auto"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-busy={isFetching}
          aria-activedescendant={
            open && activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined
          }
          value={query}
          placeholder={selected ? selected.address : placeholder}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={scheduleBlurClose}
          onKeyDown={handleKeyDown}
          className={inputClass}
        />
        {query || isFetching ? (
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2">
            {isFetching ? (
              <Loader2 className="size-4 animate-spin text-[var(--color-fg-muted)]" />
            ) : (
              <button
                type="button"
                aria-label="Clear search"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setQuery("");
                  setActiveIndex(-1);
                }}
                className="flex size-6 items-center justify-center rounded-full text-[var(--color-fg-muted)]"
              >
                <X className="size-4" />
              </button>
            )}
          </span>
        ) : null}
      </div>

      {open ? (
        <div
          id={listId}
          role="listbox"
          aria-label={label}
          onMouseDown={cancelBlurClose}
          className="overflow-hidden rounded-[14px] bg-[var(--color-bg)] shadow-[0_4px_24px_rgba(0,0,0,0.12)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_8%,transparent)]"
        >
          {showRecentHeader ? (
            <p className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-fg-muted)]">
              Recent
            </p>
          ) : null}

          {showEmpty ? (
            <p className="px-3 py-3 text-[13px] text-[var(--color-fg-muted)]">
              No matches. Try different words, or drop a pin on the map.
            </p>
          ) : null}

          {searching && data?.providerDegraded ? (
            <p className="px-3 pt-2 text-[12px] text-[var(--color-fg-muted)]">
              Showing saved places only. Map search is temporarily unavailable.
            </p>
          ) : null}

          {!searching && items.length === 0 ? (
            <p className="px-3 py-3 text-[13px] text-[var(--color-fg-muted)]">
              Type at least 2 letters to search places in Urdu or English.
            </p>
          ) : null}

          <ul className="max-h-64 overflow-y-auto">
            {items.map((item, index) => (
              <li key={item.placeId ?? `${item.source}:${item.lat},${item.lng}`}>
                <button
                  id={`${id}-option-${index}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  type="button"
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => commit(item)}
                  className={[
                    "flex w-full flex-col items-start gap-0.5 px-3 py-2.5 text-left",
                    index === activeIndex
                      ? "bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)]"
                      : "",
                  ].join(" ")}
                >
                  <span className="flex items-center gap-2" dir="auto">
                    <span className="text-[14px] font-medium text-[var(--color-fg)]">
                      {item.name}
                    </span>
                    {item.source === "catalog" ? (
                      <span className="rounded-full bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-brand)]">
                        Verified
                      </span>
                    ) : null}
                  </span>
                  <span className="text-[12px] text-[var(--color-fg-muted)]" dir="auto">
                    {categoryLabel(item.category)}
                    {categoryLabel(item.category) ? " · " : ""}
                    {item.address}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {data?.attribution && searching ? (
            <p className="px-3 py-1.5 text-[10px] leading-snug text-[var(--color-fg-muted)]">
              {data.attribution}
            </p>
          ) : null}

          {onRequestMapPin ? (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setOpen(false);
                onRequestMapPin();
              }}
              className="flex w-full items-center gap-2 border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-3 py-2.5 text-left text-[13px] font-medium text-[var(--color-brand)]"
            >
              <MapPinned className="size-4 shrink-0" />
              Can’t find it — pin the exact spot on the map
            </button>
          ) : null}
        </div>
      ) : null}

      {selected ? (
        <p className="flex items-center justify-between gap-2 rounded-[12px] bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] px-3 py-2 text-[13px] text-[var(--color-fg)]">
          <span className="truncate">Selected · {selected.address}</span>
          {onClear ? (
            <button
              type="button"
              aria-label="Clear selected location"
              onClick={onClear}
              className="shrink-0 text-[var(--color-fg-muted)]"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}

function categoryLabel(category: string | null | undefined): string | null {
  if (!category) return null;
  if (category in PLACE_CATEGORY_LABELS) {
    return PLACE_CATEGORY_LABELS[category as PlaceCategory];
  }
  return null;
}
