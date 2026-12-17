"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Clock } from "lucide-react";
import { useState } from "react";

import { AuthInput, AuthLabel } from "@/components/auth/auth-field";
import {
  WEEK_DAY_IDS,
  WEEK_DAY_META,
  setTravelDays,
  weekdayIds,
  withSharedTravelTime,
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
  const [customDays, setCustomDays] = useState(false);
  const enabled = days.filter((day) => day.enabled);
  const sharedDeparture =
    enabled[0]?.departureTime ?? days[0]?.departureTime ?? "08:00";
  const sharedReturn = enabled[0]?.returnTime ?? days[0]?.returnTime ?? "";

  function updateDay(dayId: WeekDayId, patch: Partial<WeeklyDayEntry>) {
    onChange(days.map((d) => (d.day === dayId ? { ...d, ...patch } : d)));
  }

  function toggleDay(dayId: WeekDayId) {
    const current = days.find((d) => d.day === dayId);
    if (!current) return;
    const enabling = !current.enabled;
    updateDay(dayId, {
      enabled: enabling,
      ...(enabling
        ? {
            departureTime: sharedDeparture,
            returnTime: sharedReturn || null,
          }
        : {}),
    });
  }

  function writeAllTimes(departureTime: string, returnTime: string | null) {
    onChange(withSharedTravelTime(days, departureTime, returnTime));
  }

  function selectGroup(ids: readonly WeekDayId[]) {
    onChange(
      setTravelDays(days, ids, {
        departureTime: sharedDeparture,
        returnTime: sharedReturn || null,
      }),
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-[16px] border border-[color-mix(in_srgb,var(--color-brand)_25%,transparent)] bg-[color-mix(in_srgb,var(--color-brand)_6%,var(--color-bg))] p-3">
        <p className="text-[13px] font-semibold text-[var(--color-fg)]">
          Same time for every selected day
        </p>
        <p className="mt-1 text-[12px] leading-relaxed text-[var(--color-fg-muted)]">
          Change leave or return once. It updates Monday through Sunday
          together.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div>
            <AuthLabel htmlFor="all-depart" className="mb-1.5 text-[12px]">
              Leave
            </AuthLabel>
            <AuthInput
              id="all-depart"
              type="time"
              disabled={disabled}
              value={sharedDeparture}
              className="h-11 px-3 text-[15px]"
              onChange={(event) =>
                writeAllTimes(event.target.value, sharedReturn || null)
              }
            />
          </div>
          <div>
            <AuthLabel htmlFor="all-return" className="mb-1.5 text-[12px]">
              Return
            </AuthLabel>
            <AuthInput
              id="all-return"
              type="time"
              disabled={disabled}
              value={sharedReturn ?? ""}
              className="h-11 px-3 text-[15px]"
              onChange={(event) =>
                writeAllTimes(
                  sharedDeparture,
                  event.target.value ? event.target.value : null,
                )
              }
            />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => selectGroup(weekdayIds())}
            className="rounded-full bg-[var(--color-brand)] px-3 py-1.5 text-[12px] font-semibold text-[var(--color-on-brand)] disabled:opacity-50"
          >
            Weekdays
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => selectGroup(WEEK_DAY_IDS)}
            className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-3 py-1.5 text-[12px] font-semibold text-[var(--color-fg)] disabled:opacity-50"
          >
            All 7 days
          </button>
        </div>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-1">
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
                  "font-semibold tracking-wide uppercase",
                  isRail ? "text-[10px]" : "text-[11px]",
                ].join(" ")}
              >
                {WEEK_DAY_META[dayId].short}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-[12px] text-[var(--color-fg-muted)]">
        Tap a day to include it. Every selected day uses the time above.
      </p>

      <button
        type="button"
        className="self-start text-[12px] font-semibold text-[var(--color-brand)]"
        onClick={() => setCustomDays((open) => !open)}
      >
        {customDays ? "Hide single-day times" : "Different time on one day"}
      </button>

      {customDays ? (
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
                <div
                  className={[
                    "flex items-center gap-2",
                    isRail ? "mb-2" : "mb-3",
                  ].join(" ")}
                >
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
                      className={isRail ? "h-11 px-3 text-[15px]" : undefined}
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
                      className={isRail ? "h-11 px-3 text-[15px]" : undefined}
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
      ) : null}
    </div>
  );
}
