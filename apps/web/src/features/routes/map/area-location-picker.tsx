"use client";

import { LocateFixed } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  getCitiesByProvince,
  getCity,
  getCityArea,
  nearestCity,
  PAKISTAN_PROVINCES,
  searchCityAreas,
  type CityArea,
  type CityId,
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

const selectClass =
  "h-11 w-full rounded-[14px] bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3 text-[14px] text-[var(--color-fg)] outline-none focus:shadow-[0_0_0_1.5px_var(--color-brand)]";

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
  const [provinceId, setProvinceId] = useState("");
  const [cityId, setCityId] = useState<CityId>("");
  const [areaQuery, setAreaQuery] = useState("");
  const [areaId, setAreaId] = useState("");
  const [landmark, setLandmark] = useState("");
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cities = useMemo(
    () => getCitiesByProvince(provinceId || null),
    [provinceId],
  );

  const city = getCity(cityId);
  const area = areaId && cityId ? getCityArea(cityId, areaId) : null;
  const areas = useMemo(() => {
    if (!cityId) return [];
    const q = areaQuery.trim();
    if (!q) return getCity(cityId)?.areas ?? [];
    return searchCityAreas(cityId, q, 120);
  }, [cityId, areaQuery]);

  useEffect(() => {
    const seed = sharedCityId || initialCityId;
    if (!seed) return;
    const shared = getCity(seed);
    if (!shared) return;
    setProvinceId(shared.provinceId);
    setCityId(shared.id);
  }, [sharedCityId, initialCityId]);

  const applyCity = useCallback(
    (nextCityId: CityId) => {
      const next = getCity(nextCityId);
      if (!next) return;
      setProvinceId(next.provinceId);
      setCityId(next.id);
      onSharedCityChange?.(next.id);
    },
    [onSharedCityChange],
  );

  const commitPlace = useCallback(
    (nextCityId: CityId, nextAreaId: string, nextLandmark: string) => {
      const nextCity = getCity(nextCityId);
      const nextArea = getCityArea(nextCityId, nextAreaId);
      if (!nextCity || !nextArea) return;

      setBusy(true);
      setError(null);
      try {
        const place = resolveExactPlace({
          cityId: nextCityId,
          areaId: nextAreaId,
          landmark: nextLandmark,
        });
        if (!place) {
          setError("Couldn’t pin that point. Try another landmark.");
          return;
        }
        onPlace(place, {
          provinceId: nextCity.provinceId,
          cityId: nextCity.id,
          areaId: nextArea.id,
          landmark: nextLandmark.trim() || undefined,
        });
      } catch {
        setError("Couldn’t set that point. Try another nearby area.");
      } finally {
        setBusy(false);
      }
    },
    [onPlace],
  );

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
          applyCity(nearby.id);
        }

        const label = nearby
          ? `Current location · near ${nearby.name}`
          : "Current location";

        onPlace({
          address: label,
          lat,
          lng,
          placeId: null,
          radiusMeters: 250,
          arrivalTime: null,
        });
        setLocating(false);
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

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[13px] font-medium text-[var(--color-fg-muted)]">
        {label}
      </p>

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

      <label className="sr-only" htmlFor={`${id}-province`}>
        Province
      </label>
      <select
        id={`${id}-province`}
        className={selectClass}
        value={provinceId}
        onChange={(e) => {
          setProvinceId(e.target.value);
          setCityId("");
          setAreaId("");
          setAreaQuery("");
          setLandmark("");
        }}
      >
        <option value="">Province</option>
        {PAKISTAN_PROVINCES.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>

      <label className="sr-only" htmlFor={`${id}-city`}>
        City
      </label>
      <select
        id={`${id}-city`}
        className={selectClass}
        value={cityId}
        disabled={!provinceId}
        onChange={(e) => {
          const next = e.target.value;
          setCityId(next);
          setAreaId("");
          setAreaQuery("");
          setLandmark("");
          if (next) onSharedCityChange?.(next);
        }}
      >
        <option value="">{provinceId ? "City" : "Pick province first"}</option>
        {cities.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>

      {city ? (
        <input
          type="search"
          value={areaQuery}
          onChange={(e) => setAreaQuery(e.target.value)}
          placeholder={`Search ${city.areas.length} areas in ${city.name}…`}
          className={selectClass}
          autoComplete="off"
        />
      ) : null}

      <label className="sr-only" htmlFor={`${id}-area`}>
        Area
      </label>
      <select
        id={`${id}-area`}
        className={selectClass}
        value={areaId}
        disabled={!cityId || busy}
        onChange={(e) => {
          const next = e.target.value;
          setAreaId(next);
          setLandmark("");
          if (next && cityId) {
            // Pin area center first; landmark refines it next.
            commitPlace(cityId, next, "");
          }
        }}
      >
        <option value="">
          {cityId
            ? `${areas.length} area${areas.length === 1 ? "" : "s"} · pick one`
            : "Pick city first"}
        </option>
        {areas.map((a: CityArea) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </select>

      {enableLandmark && area && city ? (
        <div className="rounded-[16px] bg-[color-mix(in_srgb,var(--color-brand)_8%,transparent)] p-3">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--color-brand)]">
            Exact point in {area.name}
          </p>
          <p className="mt-1 text-[12px] leading-relaxed text-[var(--color-fg-muted)]">
            Type where you leave or arrive — Gate 6, Chase Up, office, school
            gate. We pin a precise spot and build stops between your ends.
          </p>
          <input
            id={`${id}-landmark`}
            type="text"
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && cityId && areaId) {
                e.preventDefault();
                commitPlace(cityId, areaId, landmark);
              }
            }}
            placeholder={landmarkPlaceholder}
            className={`${selectClass} mt-2`}
            autoComplete="off"
          />
          <button
            type="button"
            disabled={busy || !landmark.trim()}
            onClick={() => {
              if (cityId && areaId) commitPlace(cityId, areaId, landmark);
            }}
            className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-[14px] bg-[var(--color-brand)] px-3 text-[13px] font-semibold text-[var(--color-on-brand)] disabled:opacity-50"
          >
            {busy ? "Pinning…" : "Pin exact location"}
          </button>
        </div>
      ) : null}

      {selectedLabel ? (
        <p className="rounded-[12px] bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] px-3 py-2 text-[13px] text-[var(--color-fg)]">
          Selected · {selectedLabel}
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
