"use client";

import type { ScheduleMode } from "@/features/routes/types";
import { ALL_DAYS } from "@/features/routes/types";

type ScheduleEditorProps = {
  mode: ScheduleMode;
  days: string[];
  leaveAfter?: string;
  leaveBefore?: string;
  onMode: (mode: ScheduleMode) => void;
  onToggleDay: (day: string) => void;
  onLeaveAfter?: (value: string) => void;
  onLeaveBefore?: (value: string) => void;
};

const MODES: Array<{ id: ScheduleMode; label: string; hint: string }> = [
  { id: "weekdays", label: "Mon–Fri", hint: "Weekday commute" },
  { id: "weekends", label: "Weekends", hint: "Sat & Sun" },
  { id: "daily", label: "Every day", hint: "All 7 days" },
  { id: "custom", label: "Custom", hint: "Pick days" },
];

const fieldClass =
  "h-12 w-full rounded-[14px] bg-[var(--color-bg-elevated)] ring-1 ring-[var(--color-border)] px-3.5 text-[15px] text-[var(--color-fg)] outline-none focus:ring-2 focus:ring-[var(--cc-color-3)]";

export function ScheduleEditor({
  mode,
  days,
  leaveAfter = "08:00",
  leaveBefore = "09:30",
  onMode,
  onToggleDay,
  onLeaveAfter,
  onLeaveBefore,
}: ScheduleEditorProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
          Repeats {days.join(", ") || "—"}
        </p>
      )}

      <div>
        <p className="mb-2 text-[12px] font-semibold text-[var(--color-fg-muted)]">
          Leave window
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              className="mb-1 block text-[11px] text-[var(--color-fg-muted)]"
              htmlFor="sched-after"
            >
              Leave after
            </label>
            <input
              id="sched-after"
              type="time"
              className={fieldClass}
              value={leaveAfter}
              onChange={(e) => onLeaveAfter?.(e.target.value)}
            />
          </div>
          <div>
            <label
              className="mb-1 block text-[11px] text-[var(--color-fg-muted)]"
              htmlFor="sched-before"
            >
              Leave before
            </label>
            <input
              id="sched-before"
              type="time"
              className={fieldClass}
              value={leaveBefore}
              onChange={(e) => onLeaveBefore?.(e.target.value)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
