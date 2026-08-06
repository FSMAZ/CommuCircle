"use client";

import type { ScheduleMode } from "@/features/routes/types";
import { ALL_DAYS } from "@/features/routes/types";

type ScheduleEditorProps = {
  mode: ScheduleMode;
  days: string[];
  onMode: (mode: ScheduleMode) => void;
  onToggleDay: (day: string) => void;
};

const MODES: Array<{ id: ScheduleMode; label: string; hint: string }> = [
  { id: "weekdays", label: "Mon-Fri", hint: "Weekday commute" },
  { id: "weekends", label: "Weekends", hint: "Sat & Sun" },
  { id: "custom", label: "Custom", hint: "Pick days" },
];

export function ScheduleEditor({
  mode,
  days,
  onMode,
  onToggleDay,
}: ScheduleEditorProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 gap-2">
        {MODES.map((m) => {
          const selected = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onMode(m.id)}
              className={[
                "min-h-12 rounded-[16px] px-2 py-3 text-center transition",
                selected
                  ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                  : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg)]",
              ].join(" ")}
            >
              <p className="text-[13px] font-semibold">{m.label}</p>
              <p
                className={[
                  "mt-0.5 text-[11px]",
                  selected ? "opacity-80" : "text-[var(--color-fg-muted)]",
                ].join(" ")}
              >
                {m.hint}
              </p>
            </button>
          );
        })}
      </div>

      {mode === "custom" ? (
        <div className="flex flex-wrap gap-2">
          {ALL_DAYS.map((day) => {
            const selected = days.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => onToggleDay(day)}
                className={[
                  "min-h-11 rounded-full px-3.5 text-[13px] font-medium transition",
                  selected
                    ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                    : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg)]",
                ].join(" ")}
              >
                {day}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-[13px] text-[var(--color-fg-muted)]">
          Repeats {days.join(", ")}
        </p>
      )}
    </div>
  );
}
