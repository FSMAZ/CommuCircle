"use client";

import type { CorridorSuggestion } from "@/features/routes/suggest-corridor-stops";

type CorridorStopsPickerProps = {
  suggestions: CorridorSuggestion[];
  checkedIds: Set<string>;
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
};

export function CorridorStopsPicker({
  suggestions,
  checkedIds,
  onToggle,
  onSelectAll,
  onClearAll,
}: CorridorStopsPickerProps) {
  if (!suggestions.length) {
    return (
      <p className="rounded-[18px] border border-dashed border-[color-mix(in_srgb,var(--color-fg)_14%,transparent)] px-4 py-4 text-[13px] text-[var(--color-fg-muted)]">
        Pin exact start and end points above. We’ll suggest corridor stops
        between them — then add any extra “I also stop here” points.
      </p>
    );
  }

  const checkedCount = suggestions.filter((s) => checkedIds.has(s.id)).length;

  return (
    <div className="rounded-[18px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <p className="text-[13px] font-semibold text-[var(--color-fg)]">
            Corridor stops
          </p>
          <p className="mt-0.5 text-[12px] text-[var(--color-fg-muted)]">
            People near these stops can request a seat · {checkedCount} selected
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
      <ul className="flex max-h-56 flex-col gap-1 overflow-y-auto">
        {suggestions.map((s, index) => {
          const checked = checkedIds.has(s.id);
          return (
            <li key={s.id}>
              <label className="flex cursor-pointer items-start gap-3 rounded-[14px] px-2 py-2 hover:bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)]">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(s.id)}
                  className="mt-1 size-4 accent-[var(--color-brand)]"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="text-[14px] font-medium text-[var(--color-fg)]">
                      {s.area.name}
                    </span>
                    <span className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-fg-muted)]">
                      {s.kind === "pickup" ? "Pickup" : "Drop-off"}
                    </span>
                  </span>
                  <span className="mt-0.5 text-[12px] text-[var(--color-fg-muted)]">
                    Stop {index + 1} · ~{Math.round(s.progress * 100)}% along
                    route
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
