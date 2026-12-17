"use client";

import { LocateFixed, MapPin, Search, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  formatAreaAddress,
  getCity,
  getCityArea,
  nearestCity,
  searchPakistanPlaces,
  type CityId,
  type PakistanPlaceHit,
} from "@/features/onboarding/pakistan-geo";
import { resolveExactPlace } from "@/features/routes/landmark-resolve";
import type { PlacePoint } from "@/features/routes/types";

export type AreaSelection = {
  provinceId: string;
  cityId: CityId;
  areaId: string;
  landmark?: string;
};

type AreaLocationPickerProps = {
  id: string;
  label: string;
  /** Keep province/city in sync across Home / Destination pickers. */
  sharedCityId?: CityId | null;
  onSharedCityChange?: (cityId: CityId) => void;
  /** Prefill city when profile already has one. */
  initialCityId?: CityId | null;
  /** Browser GPS “Use current location” (no Google billing required). */
  enableCurrentLocation?: boolean;
  /** Show exact landmark field after area (Gate 6, Chase Up, …). */
  enableLandmark?: boolean;
  landmarkPlaceholder?: string;
  selectedLabel?: string | null;
  onPlace: (place: PlacePoint, selection?: AreaSelection) => void;
};

const inputClass =
  "h-12 w-full rounded-[14px] bg-[var(--color-bg-elevated)] ring-1 ring-[var(--color-border)] pl-10 pr-10 text-[15px] text-[var(--color-fg)] outline-none placeholder:text-[var(--color-fg-muted)] focus:ring-2 focus:ring-[var(--cc-color-3)]";

export function AreaLocationPicker({
  id,
  label,
  sharedCityId,
  onSharedCityChange,
  initialCityId = null,
  enableCurrentLocation = false,
  enableLandmark = true,
  landmarkPlaceholder = "Exact point · e.g. Gate 6, Chase Up, office gate…",
  selectedLabel = null,
  onPlace,
}: AreaLocationPickerProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [cityId, setCityId] = useState<CityId>("");
  const [areaId, setAreaId] = useState("");
  const [landmark, setLandmark] = useState("");
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const seed = sharedCityId || initialCityId;
    if (!seed) return;
    if (getCity(seed)) setCityId(seed);
  }, [sharedCityId, initialCityId]);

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
    // Empty focus: suggest areas in active city, else popular cities/areas.
    return searchPakistanPlaces(q, q ? 28 : 16, {
      cityId: q ? null : cityId || sharedCityId || null,
    });
  }, [query, cityId, sharedCityId]);

  const city = getCity(cityId);
  const area = areaId && cityId ? getCityArea(cityId, areaId) : null;

  const commitHit = useCallback(
    (hit: PakistanPlaceHit) => {
      const nextCity = getCity(hit.cityId);
      if (!nextCity) return;

      setBusy(true);
      setError(null);
      try {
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
          setAreaId(hit.areaId);
        } else {
          place = {
            address: hit.fullAddress,
            lat: hit.lat,
            lng: hit.lng,
            placeId: null,
            radiusMeters: 400,
            arrivalTime: null,
          };
          // Prefer a central named area when picking a city so corridor logic works.
          const centerArea =
            nextCity.areas.find((a) =>
              a.name.toLowerCase().includes(nextCity.name.toLowerCase()),
            ) ?? nextCity.areas[0];
          if (centerArea) {
            setAreaId(centerArea.id);
            selection = {
              provinceId: nextCity.provinceId,
              cityId: nextCity.id,
              areaId: centerArea.id,
            };
          } else {
            setAreaId("");
          }
        }

        setCityId(nextCity.id);
        onSharedCityChange?.(nextCity.id);
        setQuery(hit.label);
        setLandmark("");
        setOpen(false);
        onPlace(place, selection);
      } catch {
        setError("Couldn’t set that point. Try another address.");
      } finally {
        setBusy(false);
      }
    },
    [onPlace, onSharedCityChange],
  );

  const commitLandmark = useCallback(() => {
    if (!cityId || !areaId) return;
    const nextCity = getCity(cityId);
    const nextArea = getCityArea(cityId, areaId);
    if (!nextCity || !nextArea) return;

    setBusy(true);
    setError(null);
    try {
      const place = resolveExactPlace({
        cityId,
        areaId,
        landmark,
      });
      if (!place) {
        setError("Couldn’t pin that point. Try another landmark.");
        return;
      }
      onPlace(place, {
        provinceId: nextCity.provinceId,
        cityId: nextCity.id,
        areaId: nextArea.id,
        landmark: landmark.trim() || undefined,
      });
    } catch {
      setError("Couldn’t set that point. Try another nearby area.");
    } finally {
      setBusy(false);
    }
  }, [areaId, cityId, landmark, onPlace]);

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setError("Location is not available on this device.");
      return;
    }
    setLocating(true);
    setError(null);
    setAreaId("");
    setLandmark("");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const nearby = nearestCity(lat, lng);
        if (nearby) {
          setCityId(nearby.id);
          onSharedCityChange?.(nearby.id);
          const nearArea =
            nearby.areas
              .map((a) => ({
                a,
                d: (a.lat - lat) ** 2 + (a.lng - lng) ** 2,
              }))
              .sort((x, y) => x.d - y.d)[0]?.a ?? null;
          if (nearArea) {
            setAreaId(nearArea.id);
            setQuery(nearArea.name);
            onPlace(
              {
                address: `${nearArea.name}, ${nearby.name}, ${nearby.province}, Pakistan`,
                lat,
                lng,
                placeId: null,
                radiusMeters: 250,
                arrivalTime: null,
              },
              {
                provinceId: nearby.provinceId,
                cityId: nearby.id,
                areaId: nearArea.id,
              },
            );
          } else {
            setQuery(nearby.name);
            onPlace({
              address: `Current location · near ${nearby.name}, ${nearby.province}, Pakistan`,
              lat,
              lng,
              placeId: null,
              radiusMeters: 250,
              arrivalTime: null,
            });
          }
        } else {
          setQuery("Current location");
          onPlace({
            address: "Current location",
            lat,
            lng,
            placeId: null,
            radiusMeters: 250,
            arrivalTime: null,
          });
        }
        setLocating(false);
        setOpen(false);
      },
      (err) => {
        setLocating(false);
        setError(
          err.code === err.PERMISSION_DENIED
            ? "Allow location access to use your current place."
            : "Couldn’t read your current location.",
        );
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 30_000 },
    );
  }

  const displaySelected =
    selectedLabel ||
    (area && city
      ? formatAreaAddress(city, area)
      : city
        ? `${city.name}, ${city.province}, Pakistan`
        : null);

  return (
    <div className="flex flex-col gap-2" ref={rootRef}>
      <label
        htmlFor={id}
        className="text-[13px] font-medium text-[var(--color-fg-muted)]"
      >
        {label}
      </label>

      {enableCurrentLocation ? (
        <button
          type="button"
          onClick={() => useCurrentLocation()}
          disabled={locating}
          className="inline-flex h-11 w-full items-center gap-2 rounded-[14px] bg-[color-mix(in_srgb,var(--color-brand)_10%,transparent)] px-3 text-left text-[14px] font-medium text-[var(--color-brand)]"
        >
          <LocateFixed className="size-4 shrink-0" />
          {locating ? "Getting your location…" : "Use current location"}
        </button>
      ) : null}

      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[var(--color-fg-muted)]"
          aria-hidden
        />
        <input
          id={id}
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && hits[activeIdx] ? `${listId}-opt-${activeIdx}` : undefined
          }
          value={query}
          disabled={busy}
          placeholder="Type area, colony, or city… e.g. Gulshan, DHA, Lahore"
          autoComplete="off"
          className={inputClass}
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
            className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--color-fg-muted)] hover:bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)]"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              setOpen(true);
              setActiveIdx(0);
            }}
          >
            <X className="size-3.5" />
          </button>
        ) : null}

        {open ? (
          <ul
            id={listId}
            role="listbox"
            className="absolute z-40 mt-2 max-h-64 w-full overflow-y-auto rounded-[16px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[var(--color-bg-elevated)] py-1 shadow-[0_16px_40px_-20px_color-mix(in_srgb,var(--color-fg)_45%,transparent)]"
          >
            {hits.map((hit, idx) => {
              const active = idx === activeIdx;
              return (
                <li key={hit.id} role="presentation">
                  <button
                    type="button"
                    id={`${listId}-opt-${idx}`}
                    role="option"
                    aria-selected={active}
                    className={[
                      "flex w-full items-start gap-3 px-3 py-2.5 text-left transition",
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
                        "mt-0.5 size-4 shrink-0",
                        active
                          ? "text-[var(--color-brand)]"
                          : "text-[var(--color-fg-muted)]",
                      ].join(" ")}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-medium text-[var(--color-fg)]">
                        {hit.label}
                      </span>
                      <span className="mt-0.5 block truncate text-[12px] text-[var(--color-fg-muted)]">
                        {hit.fullAddress}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-[var(--color-fg-muted)]">
                        {hit.subtitle}
                        {hit.kind === "city" ? " · City" : " · Area"}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
            {!hits.length ? (
              <li className="px-4 py-3 text-[13px] text-[var(--color-fg-muted)]">
                No match. Try another area, colony, or city name.
              </li>
            ) : null}
          </ul>
        ) : null}
      </div>

      {enableLandmark && area && city ? (
        <div className="rounded-[16px] bg-[color-mix(in_srgb,var(--color-brand)_8%,transparent)] p-3">
          <p className="text-[12px] font-semibold tracking-[0.12em] text-[var(--color-brand)] uppercase">
            Exact point in {area.name}
          </p>
          <p className="mt-1 text-[12px] leading-relaxed text-[var(--color-fg-muted)]">
            Optional — Gate 6, Chase Up, office, school gate. Corridor stops
            still build as soon as start and end are set.
          </p>
          <input
            id={`${id}-landmark`}
            type="text"
            aria-label={`Exact point in ${area.name} (optional)`}
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitLandmark();
              }
            }}
            placeholder={landmarkPlaceholder}
            className="mt-2 h-11 w-full rounded-[14px] bg-[var(--color-bg-elevated)] px-3 text-[14px] text-[var(--color-fg)] ring-1 ring-[var(--color-border)] outline-none focus:ring-2 focus:ring-[var(--cc-color-3)]"
            autoComplete="off"
          />
          <button
            type="button"
            disabled={busy || !landmark.trim()}
            onClick={() => commitLandmark()}
            className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-[14px] bg-[var(--color-brand)] px-3 text-[13px] font-semibold text-[var(--color-on-brand)] disabled:opacity-50"
          >
            {busy ? "Pinning…" : "Pin exact location"}
          </button>
        </div>
      ) : null}

      {displaySelected ? (
        <p className="rounded-[12px] bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] px-3 py-2 text-[13px] leading-snug text-[var(--color-fg)]">
          Selected · {displaySelected}
        </p>
      ) : null}

      {error ? (
        <p className="text-[12px] text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
