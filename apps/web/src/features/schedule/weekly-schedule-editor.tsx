"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Clock } from "lucide-react";

import { AuthInput, AuthLabel } from "@/components/auth/auth-field";
import {
  WEEK_DAY_IDS,
  WEEK_DAY_META,
  type WeekDayId,
  type WeeklyDayEntry,
} from "@/features/schedule/weekly-schedule.types";

type WeeklyScheduleEditorProps = {
  days: WeeklyDayEntry[];
  onChange: (days: WeeklyDayEntry[]) => void;
  disabled?: boolean;
  /** Narrow dashboard rail — stacked fields, 4-col day grid. */
  variant?: "page" | "rail";
};

export function WeeklyScheduleEditor({
  days,
  onChange,
  disabled,
  variant = "page",
}: WeeklyScheduleEditorProps) {
  const isRail = variant === "rail";
  const reduce = useReducedMotion();

  function updateDay(dayId: WeekDayId, patch: Partial<WeeklyDayEntry>) {
    onChange(
      days.map((d) => (d.day === dayId ? { ...d, ...patch } : d)),
    );
  }

  function toggleDay(dayId: WeekDayId) {
    const current = days.find((d) => d.day === dayId);
    if (!current) return;
    updateDay(dayId, { enabled: !current.enabled });
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        className={[
          "mb-1 grid gap-2",
          isRail ? "grid-cols-4" : "grid-cols-4 sm:grid-cols-7",
        ].join(" ")}
      >
        {WEEK_DAY_IDS.map((dayId) => {
          const entry = days.find((d) => d.day === dayId);
          const on = entry?.enabled ?? false;
          return (
            <button
              key={dayId}
              type="button"
              disabled={disabled}
              onClick={() => toggleDay(dayId)}
              className={[
                "flex flex-col items-center justify-center rounded-xl text-center transition",
                isRail ? "min-h-[44px] py-2" : "min-h-[52px]",
                on
                  ? "bg-[var(--color-brand)] text-[var(--color-on-brand)] shadow-[var(--elev-1)]"
                  : "bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] text-[var(--color-fg-muted)] hover:bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)]",
              ].join(" ")}
              aria-pressed={on}
            >
              <span
                className={[
                  "font-semibold uppercase tracking-wide",
                  isRail ? "text-[10px]" : "text-[11px]",
                ].join(" ")}
              >
                {WEEK_DAY_META[dayId].short}
              </span>
            </button>
          );
        })}
      </div>

      {!isRail ? (
        <p className="text-[12px] text-[var(--color-fg-muted)]">
          Tap a day to toggle. Set departure and optional return below.
        </p>
      ) : null}

      <div className="mt-2 flex flex-col gap-3">
        {WEEK_DAY_IDS.map((dayId, index) => {
          const entry = days.find((d) => d.day === dayId);
          if (!entry?.enabled) return null;

          return (
            <motion.div
              key={dayId}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03, duration: 0.25 }}
              className={[
                "rounded-[16px] border border-[color-mix(in_srgb,var(--color-brand)_25%,transparent)] bg-[color-mix(in_srgb,var(--color-brand)_6%,var(--color-bg))]",
                isRail ? "p-3" : "rounded-[18px] p-4",
              ].join(" ")}
            >
              <div className={["flex items-center gap-2", isRail ? "mb-2" : "mb-3"].join(" ")}>
                <span
                  className={[
                    "flex items-center justify-center rounded-full bg-[var(--color-brand)] font-bold text-[var(--color-on-brand)]",
                    isRail ? "size-7 text-[11px]" : "size-8 text-[12px]",
                  ].join(" ")}
                >
                  {WEEK_DAY_META[dayId].short}
                </span>
                <p
                  className={[
                    "font-semibold text-[var(--color-fg)]",
                    isRail ? "text-[14px]" : "text-[15px]",
                  ].join(" ")}
                >
                  {WEEK_DAY_META[dayId].label}
                </p>
              </div>

              <div
                className={
                  isRail
                    ? "flex flex-col gap-2.5"
                    : "grid grid-cols-1 gap-3 sm:grid-cols-2"
                }
              >
                <div>
                  <AuthLabel
                    htmlFor={`depart-${dayId}`}
                    className={isRail ? "mb-1.5 text-[12px]" : undefined}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="size-3.5" />
                      Departure
                    </span>
                  </AuthLabel>
                  <AuthInput
                    id={`depart-${dayId}`}
                    type="time"
                    disabled={disabled}
                    value={entry.departureTime}
                    className={
                      isRail ? "h-11 px-3 text-[15px]" : undefined
                    }
                    onChange={(e) =>
                      updateDay(dayId, { departureTime: e.target.value })
                    }
                  />
                </div>
                <div>
                  <AuthLabel
                    htmlFor={`return-${dayId}`}
                    className={isRail ? "mb-1.5 text-[12px]" : undefined}
                  >
                    Return{" "}
                    <span className="font-normal text-[var(--color-fg-muted)]">
                      (optional)
                    </span>
                  </AuthLabel>
                  <AuthInput
                    id={`return-${dayId}`}
                    type="time"
                    disabled={disabled}
                    value={entry.returnTime ?? ""}
                    className={
                      isRail ? "h-11 px-3 text-[15px]" : undefined
                    }
                    onChange={(e) =>
                      updateDay(dayId, {
                        returnTime: e.target.value ? e.target.value : null,
                      })
                    }
                  />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
