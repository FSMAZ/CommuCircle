"use client";

import { Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { AuthLabel } from "@/components/auth/auth-field";
import {
  getCity,
  getCitiesByProvince,
  PAKISTAN_PROVINCES,
  searchCityAreas,
  type CityId,
} from "@/features/onboarding/pakistan-geo";
import type {
  FixedSchedule,
  ScheduleCategory,
} from "@/features/onboarding/types";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

const CATEGORIES: Array<{ id: ScheduleCategory; label: string }> = [
  { id: "work", label: "Work" },
  { id: "university", label: "University" },
  { id: "errand", label: "Errands" },
  { id: "family", label: "Family" },
  { id: "custom", label: "Custom" },
];

const selectClass =
  "h-14 w-full appearance-none rounded-[14px] border-0 bg-[color-mix(in_srgb,var(--color-fg)_5%,var(--color-bg))] px-4 text-[17px] text-[var(--color-fg)] outline-none focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-brand)_18%,transparent)]";

type SchedulesStepProps = {
  cityId: CityId | null;
  schedules: FixedSchedule[];
  onCityChange: (cityId: CityId) => void;
  onChange: (schedules: FixedSchedule[]) => void;
};

function newSchedule(category: ScheduleCategory = "work"): FixedSchedule {
  const meta = CATEGORIES.find((c) => c.id === category)!;
  return {
    id: crypto.randomUUID(),
    category,
    label: meta.label,
    from: "",
    to: "",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    leaveAfter: "08:00",
    leaveBefore: "09:30",
  };
}

export function SchedulesStep({
  cityId,
  schedules,
  onCityChange,
  onChange,
}: SchedulesStepProps) {
  const list = schedules.length ? schedules : [newSchedule()];
  const selectedCity = getCity(cityId);
  const [provinceId, setProvinceId] = useState(selectedCity?.provinceId ?? "");
  const cities = useMemo(
    () => getCitiesByProvince(provinceId || null),
    [provinceId],
  );
  const areas = useMemo(
    () => (cityId ? searchCityAreas(cityId, "", 500) : []),
    [cityId],
  );

  function update(id: string, patch: Partial<FixedSchedule>) {
    onChange(list.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  function remove(id: string) {
    const next = list.filter((s) => s.id !== id);
    onChange(next.length ? next : [newSchedule()]);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <div>
          <AuthLabel htmlFor="province">Province</AuthLabel>
          <select
            id="province"
            value={provinceId}
            onChange={(e) => {
              setProvinceId(e.target.value);
              onCityChange("" as CityId);
            }}
            className={selectClass}
          >
            <option value="">Select province</option>
            {PAKISTAN_PROVINCES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <AuthLabel htmlFor="city">City</AuthLabel>
          <select
            id="city"
            value={cityId ?? ""}
            disabled={!provinceId}
            onChange={(e) => onCityChange(e.target.value as CityId)}
            className={selectClass}
          >
            <option value="" disabled>
              {provinceId ? "Select city" : "Pick province first"}
            </option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
        Add up to 3 fixed schedules (office, uni, etc.). Pick areas from the
        list so matching stays accurate.
      </p>

      {list.map((schedule, index) => (
        <article
          key={schedule.id}
          className="rounded-[20px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-[13px] font-semibold text-[var(--color-fg)]">
              Schedule {index + 1}
            </p>
            {list.length > 1 ? (
              <button
                type="button"
                aria-label="Remove schedule"
                className="flex size-9 items-center justify-center rounded-full text-[var(--color-fg-muted)]"
                onClick={() => remove(schedule.id)}
              >
                <Trash2 className="size-4" />
              </button>
            ) : null}
          </div>

          <div className="mb-3 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() =>
                  update(schedule.id, { category: c.id, label: c.label })
                }
                className={[
                  "rounded-[10px] px-3 py-1.5 text-[12px] font-medium transition",
                  schedule.category === c.id
                    ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                    : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg)]",
                ].join(" ")}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <div>
              <AuthLabel htmlFor={`from-${schedule.id}`}>From area</AuthLabel>
              <select
                id={`from-${schedule.id}`}
                value={schedule.from}
                disabled={!cityId}
                onChange={(e) => update(schedule.id, { from: e.target.value })}
                className={selectClass}
              >
                <option value="">
                  {cityId ? "Select start area" : "Pick city first"}
                </option>
                {areas.map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <AuthLabel htmlFor={`to-${schedule.id}`}>To area</AuthLabel>
              <select
                id={`to-${schedule.id}`}
                value={schedule.to}
                disabled={!cityId}
                onChange={(e) => update(schedule.id, { to: e.target.value })}
                className={selectClass}
              >
                <option value="">
                  {cityId ? "Select end area" : "Pick city first"}
                </option>
                {areas.map((a) => (
                  <option key={`to-${a.id}`} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {DAYS.map((day) => {
              const on = schedule.days.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    const days = on
                      ? schedule.days.filter((d) => d !== day)
                      : [...schedule.days, day];
                    update(schedule.id, { days });
                  }}
                  className={[
                    "min-w-11 rounded-[10px] px-2.5 py-2 text-[12px] font-semibold",
                    on
                      ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                      : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg-muted)]",
                  ].join(" ")}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <AuthLabel htmlFor={`after-${schedule.id}`}>
                Leave after
              </AuthLabel>
              <input
                id={`after-${schedule.id}`}
                type="time"
                value={schedule.leaveAfter}
                onChange={(e) =>
                  update(schedule.id, { leaveAfter: e.target.value })
                }
                className={selectClass}
              />
            </div>
            <div>
              <AuthLabel htmlFor={`before-${schedule.id}`}>
                Leave before
              </AuthLabel>
              <input
                id={`before-${schedule.id}`}
                type="time"
                value={schedule.leaveBefore}
                onChange={(e) =>
                  update(schedule.id, { leaveBefore: e.target.value })
                }
                className={selectClass}
              />
            </div>
          </div>
        </article>
      ))}

      {list.length < 3 ? (
        <button
          type="button"
          onClick={() => onChange([...list, newSchedule()])}
          className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[var(--color-bg-elevated)] px-4 py-3 text-[14px] font-medium text-[var(--color-fg)] shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]"
        >
          <Plus className="size-4" />
          Add another schedule
        </button>
      ) : null}
    </div>
  );
}

export function schedulesAreValid(schedules: FixedSchedule[]) {
  if (!schedules.length) return false;
  return schedules.every(
    (s) =>
      s.from.trim().length > 1 &&
      s.to.trim().length > 1 &&
      s.days.length > 0 &&
      s.leaveAfter &&
      s.leaveBefore,
  );
}
