"use client";

import type { CityId } from "@/features/onboarding/pakistan-geo";
import { LocationSearchField } from "@/features/routes/map/location-search-field";
import type { AreaSelection } from "@/features/routes/map/area-location-picker";
import type { CorridorSuggestion } from "@/features/routes/suggest-corridor-stops";
import type { PlacePoint, StopKind } from "@/features/routes/types";

type CorridorStopsPickerProps = {
  suggestions: CorridorSuggestion[];
  checkedIds: Set<string>;
  sharedCityId?: CityId | null;
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onChangeLocation: (
    id: string,
    place: PlacePoint,
    selection?: AreaSelection,
  ) => void;
  onChangeKind?: (id: string, kind: StopKind) => void;
};

export function CorridorStopsPicker({
  suggestions,
  checkedIds,
  sharedCityId = null,
  onToggle,
  onSelectAll,
  onClearAll,
  onChangeLocation,
  onChangeKind,
}: CorridorStopsPickerProps) {
  if (!suggestions.length) {
    return (
      <p className="rounded-[18px] border border-dashed border-[color-mix(in_srgb,var(--color-fg)_14%,transparent)] px-4 py-4 text-[13px] text-[var(--color-fg-muted)]">
        Set start and end above. We’ll suggest corridor stops — you can edit
        each one or turn it off.
      </p>
    );
  }

  const checkedCount = suggestions.filter((s) => checkedIds.has(s.id)).length;

  return (
    <div className="rounded-[18px] bg-[var(--color-bg-elevated)] p-3 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <p className="text-[13px] font-semibold text-[var(--color-fg)]">
            Corridor stops
          </p>
          <p className="mt-0.5 text-[12px] text-[var(--color-fg-muted)]">
            Edit any stop with the search below · {checkedCount} on route
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onSelectAll}
            className="text-[12px] font-semibold text-[var(--color-brand)]"
          >
            All
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="text-[12px] font-semibold text-[var(--color-fg-muted)]"
          >
            Clear
          </button>
        </div>
      </div>
      <ul className="flex max-h-[32rem] flex-col gap-2.5 overflow-y-auto">
        {suggestions.map((s, index) => {
          const checked = checkedIds.has(s.id);
          return (
            <li
              key={s.id}
              className="rounded-[14px] bg-[color-mix(in_srgb,var(--color-bg)_70%,transparent)] px-2.5 py-2.5"
            >
              <div className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(s.id)}
                  className="mt-1.5 size-4 shrink-0 accent-[var(--color-brand)]"
                  aria-label={`Include ${s.area.name}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <span className="text-[12px] font-semibold text-[var(--color-fg-muted)]">
                      Stop {index + 1}
                    </span>
                    {onChangeKind ? (
                      <select
                        value={s.kind}
                        onChange={(e) =>
                          onChangeKind(s.id, e.target.value as StopKind)
                        }
                        className="h-7 rounded-full bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-2 text-[10px] font-semibold tracking-wide text-[var(--color-fg-muted)] uppercase outline-none"
                        aria-label="Stop type"
                      >
                        <option value="pickup">Pickup</option>
                        <option value="dropoff">Drop-off</option>
                      </select>
                    ) : (
                      <span className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[var(--color-fg-muted)] uppercase">
                        {s.kind === "pickup" ? "Pickup" : "Drop-off"}
                      </span>
                    )}
                  </div>
                  <LocationSearchField
                    id={`corridor-edit-${s.id}`}
                    placeholder="Change this stop location…"
                    selectedLabel={s.address}
                    sharedCityId={sharedCityId}
                    onPlace={(place, selection) =>
                      onChangeLocation(s.id, place, selection)
                    }
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
