"use client";

import { MapPin, Search, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  getCity,
  searchPakistanPlaces,
  type CityId,
  type PakistanPlaceHit,
} from "@/features/onboarding/pakistan-geo";
import { resolveExactPlace } from "@/features/routes/landmark-resolve";
import type { AreaSelection } from "@/features/routes/map/area-location-picker";
import type { PlacePoint } from "@/features/routes/types";

type LocationSearchFieldProps = {
  id: string;
  label?: string;
  placeholder?: string;
  selectedLabel?: string | null;
  sharedCityId?: CityId | null;
  onPlace: (place: PlacePoint, selection?: AreaSelection) => void;
};

/**
 * Compact typeahead for editing a single stop / corridor point.
 * Nationwide Pakistan catalog — full address in dropdown.
 */
export function LocationSearchField({
  id,
  label,
  placeholder = "Search area or city…",
  selectedLabel = null,
  sharedCityId = null,
  onPlace,
}: LocationSearchFieldProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const hits = useMemo(() => {
    const q = query.trim();
    return searchPakistanPlaces(q, q ? 20 : 12, {
      cityId: q ? null : sharedCityId,
    });
  }, [query, sharedCityId]);

  const commitHit = useCallback(
    (hit: PakistanPlaceHit) => {
      const nextCity = getCity(hit.cityId);
      if (!nextCity) return;

      let place: PlacePoint;
      let selection: AreaSelection | undefined;

      if (hit.kind === "area" && hit.areaId) {
        const resolved = resolveExactPlace({
          cityId: hit.cityId,
          areaId: hit.areaId,
          landmark: "",
        });
        place =
          resolved ??
          ({
            address: hit.fullAddress,
            lat: hit.lat,
            lng: hit.lng,
            placeId: null,
            radiusMeters: 250,
            arrivalTime: null,
          } satisfies PlacePoint);
        selection = {
          provinceId: nextCity.provinceId,
          cityId: nextCity.id,
          areaId: hit.areaId,
        };
      } else {
        const centerArea =
          nextCity.areas.find((a) =>
            a.name.toLowerCase().includes(nextCity.name.toLowerCase()),
          ) ?? nextCity.areas[0];
        place = {
          address: hit.fullAddress,
          lat: hit.lat,
          lng: hit.lng,
          placeId: null,
          radiusMeters: 350,
          arrivalTime: null,
        };
        if (centerArea) {
          selection = {
            provinceId: nextCity.provinceId,
            cityId: nextCity.id,
            areaId: centerArea.id,
          };
        }
      }

      setQuery(hit.label);
      setOpen(false);
      onPlace(place, selection);
    },
    [onPlace],
  );

  return (
    <div className="flex flex-col gap-1.5" ref={rootRef}>
      {label ? (
        <p className="text-[12px] font-medium text-[var(--color-fg-muted)]">
          {label}
        </p>
      ) : null}
      <div className="relative">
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
          placeholder={selectedLabel || placeholder}
          autoComplete="off"
          className="h-11 w-full rounded-[12px] bg-[var(--color-bg-elevated)] pr-9 pl-9 text-[14px] text-[var(--color-fg)] ring-1 ring-[var(--color-border)] outline-none placeholder:text-[var(--color-fg-muted)] focus:ring-2 focus:ring-[var(--cc-color-3)]"
          onFocus={() => {
            setOpen(true);
            setActiveIdx(0);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActiveIdx(0);
          }}
          onKeyDown={(e) => {
            if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
              setOpen(true);
              return;
            }
            if (!open) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIdx((i) =>
                Math.min(i + 1, Math.max(hits.length - 1, 0)),
              );
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIdx((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              const hit = hits[activeIdx];
              if (hit) commitHit(hit);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
        />
        {query ? (
          <button
            type="button"
            className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-[var(--color-fg-muted)]"
            aria-label="Clear"
            onClick={() => {
              setQuery("");
              setOpen(true);
            }}
          >
            <X className="size-3.5" />
          </button>
        ) : null}

        {open ? (
          <ul
            id={listId}
            role="listbox"
            className="absolute z-50 mt-1.5 max-h-52 w-full overflow-y-auto rounded-[14px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[var(--color-bg-elevated)] py-1 shadow-[0_16px_40px_-20px_color-mix(in_srgb,var(--color-fg)_45%,transparent)]"
          >
            {hits.map((hit, idx) => {
              const active = idx === activeIdx;
              return (
                <li key={hit.id} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    className={[
                      "flex w-full items-start gap-2.5 px-3 py-2 text-left",
                      active
                        ? "bg-[color-mix(in_srgb,var(--color-brand)_10%,transparent)]"
                        : "hover:bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)]",
                    ].join(" ")}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => commitHit(hit)}
                  >
                    <MapPin
                      className={[
                        "mt-0.5 size-3.5 shrink-0",
                        active
                          ? "text-[var(--color-brand)]"
                          : "text-[var(--color-fg-muted)]",
                      ].join(" ")}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-[var(--color-fg)]">
                        {hit.label}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-[var(--color-fg-muted)]">
                        {hit.fullAddress}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
            {!hits.length ? (
              <li className="px-3 py-2.5 text-[12px] text-[var(--color-fg-muted)]">
                No match. Try another area or city.
              </li>
            ) : null}
          </ul>
        ) : null}
      </div>
      {selectedLabel ? (
        <p className="truncate text-[11px] text-[var(--color-fg-muted)]">
          Now · {selectedLabel}
        </p>
      ) : null}
    </div>
  );
}
