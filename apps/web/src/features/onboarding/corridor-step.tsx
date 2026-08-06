"use client";

import { useMemo, useState } from "react";

import { AuthInput, AuthLabel } from "@/components/auth/auth-field";
import {
  PAKISTAN_CITIES,
  searchCityAreas,
  type CityArea,
  type CityId,
} from "@/features/onboarding/pakistan-geo";

type CorridorStepProps = {
  cityId: CityId | null;
  startId: string | null;
  endId: string | null;
  startName: string | null;
  endName: string | null;
  onCityChange: (cityId: CityId) => void;
  onSelectStart: (area: CityArea) => void;
  onSelectEnd: (area: CityArea) => void;
};

function AreaPicker({
  label,
  inputId,
  cityId,
  selectedName,
  excludeId,
  disabled,
  onSelect,
}: {
  label: string;
  inputId: string;
  cityId: CityId | null;
  selectedName: string | null;
  excludeId: string | null;
  disabled?: boolean;
  onSelect: (area: CityArea) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const results = useMemo(() => {
    if (!cityId) return [];
    return searchCityAreas(cityId, query, 16).filter((a) => a.id !== excludeId);
  }, [cityId, query, excludeId]);

  return (
    <div className="relative">
      <AuthLabel htmlFor={inputId}>{label}</AuthLabel>
      <AuthInput
        id={inputId}
        value={open ? query : selectedName ?? query}
        placeholder={cityId ? "Search area…" : "Choose a city first"}
        autoComplete="off"
        disabled={disabled || !cityId}
        onFocus={() => {
          if (!cityId) return;
          setOpen(true);
          setQuery(selectedName ?? "");
        }}
        onBlur={() => {
          window.setTimeout(() => setOpen(false), 120);
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
      />
      {selectedName && !open ? (
        <p className="mt-1.5 text-[12px] text-[var(--color-brand)]">
          Selected · {selectedName}
        </p>
      ) : null}
      {open && cityId ? (
        <ul className="absolute z-30 mt-2 max-h-56 w-full overflow-y-auto rounded-[16px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[var(--color-bg)] py-1 shadow-[0_16px_40px_-24px_color-mix(in_srgb,var(--color-fg)_45%,transparent)]">
          {results.map((area) => (
            <li key={area.id}>
              <button
                type="button"
                className="flex w-full px-4 py-3 text-left text-[14px] text-[var(--color-fg)] hover:bg-[color-mix(in_srgb,var(--color-brand)_8%,transparent)]"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onSelect(area);
                  setQuery(area.name);
                  setOpen(false);
                }}
              >
                {area.name}
              </button>
            </li>
          ))}
          {!results.length ? (
            <li className="px-4 py-3 text-[13px] text-[var(--color-fg-muted)]">
              No area match in this city.
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

export function CorridorStep({
  cityId,
  startId,
  endId,
  startName,
  endName,
  onCityChange,
  onSelectStart,
  onSelectEnd,
}: CorridorStepProps) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <AuthLabel htmlFor="city">City</AuthLabel>
        <select
          id="city"
          value={cityId ?? ""}
          onChange={(e) => onCityChange(e.target.value as CityId)}
          className="h-14 w-full appearance-none rounded-[14px] border-0 bg-[color-mix(in_srgb,var(--color-fg)_5%,var(--color-bg))] px-4 text-[17px] text-[var(--color-fg)] outline-none focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-brand)_18%,transparent)]"
        >
          <option value="" disabled>
            Select city in Pakistan
          </option>
          {PAKISTAN_CITIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <AreaPicker
        label="Start area"
        inputId="corridor-start"
        cityId={cityId}
        selectedName={startName}
        excludeId={endId}
        onSelect={onSelectStart}
      />
      <AreaPicker
        label="Destination"
        inputId="corridor-end"
        cityId={cityId}
        selectedName={endName}
        excludeId={startId}
        onSelect={onSelectEnd}
      />

      {startId && endId && startId === endId ? (
        <p className="text-[13px] text-[var(--color-danger)]">
          Pick two different areas.
        </p>
      ) : null}

      <p className="text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
        Example: Karachi → Malir Cantt to Jail Chowrangi. Next you’ll see the
        map and up to 10 stops you can turn off.
      </p>
    </div>
  );
}
