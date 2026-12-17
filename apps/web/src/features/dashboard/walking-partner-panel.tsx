"use client";

import { Button } from "@commucircle/ui";
import {
  CalendarDays,
  Clock3,
  Footprints,
  MapPin,
  MessageCircle,
  Plus,
  ShieldCheck,
  Sun,
  Moon,
  Trash2,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import type { WalkMapPoint } from "@/features/dashboard/walking-partner-map";
import {
  DEFAULT_WALKING_PREFS,
  DEFAULT_WALK_SCHEDULE,
  MATCH_CATEGORY_LABELS,
  WEEK_DAYS,
  loadWalkSchedules,
  loadWalkingPrefs,
  matchWalkingPartners,
  saveWalkSchedules,
  saveWalkingPrefs,
  type WalkPace,
  type WalkScheduleEntry,
  type WalkingPartnerPrefs,
  type WalkingWindow,
} from "@/features/dashboard/walking-partner-logic";
import type { FixedSchedule } from "@/features/onboarding/types";

type WalkingPartnerPanelProps = {
  homeArea: string | null;
  workArea: string | null;
  home: WalkMapPoint | null;
  work: WalkMapPoint | null;
  schedules: FixedSchedule[];
  displayName?: string;
};

function uid() {
  return `ws-${Date.now().toString(36)}`;
}

export function WalkingPartnerPanel({
  homeArea,
  workArea,
  home,
  work,
  schedules,
  displayName,
}: WalkingPartnerPanelProps) {
  const [prefs, setPrefs] = useState<WalkingPartnerPrefs>(
    DEFAULT_WALKING_PREFS,
  );
  const [walkSchedules, setWalkSchedules] = useState<WalkScheduleEntry[]>([]);
  const [draft, setDraft] = useState<WalkScheduleEntry>({
    ...DEFAULT_WALK_SCHEDULE,
    id: uid(),
    meetPoint: homeArea?.split(",")[0] ?? "",
  });
  const [saved, setSaved] = useState(false);
  const [contactId, setContactId] = useState<string | null>(null);

  useEffect(() => {
    setPrefs(loadWalkingPrefs());
    setWalkSchedules(loadWalkSchedules());
  }, []);

  const persistSchedules = useCallback((next: WalkScheduleEntry[]) => {
    setWalkSchedules(next);
    saveWalkSchedules(next);
    window.dispatchEvent(new Event("cc-walk-schedule-updated"));
  }, []);

  const matches = useMemo(
    () =>
      prefs.enabled
        ? matchWalkingPartners({
            homeArea,
            workArea,
            home: home ? { lat: home.lat, lng: home.lng } : null,
            work: work ? { lat: work.lat, lng: work.lng } : null,
            schedules,
            walkSchedules,
            prefs,
          })
        : [],
    [homeArea, workArea, home, work, schedules, walkSchedules, prefs],
  );

  const corridorLabel =
    homeArea && workArea
      ? `${homeArea.split(",")[0]} → ${workArea.split(",")[0]}`
      : "Set home & work in Schedule";

  function patchPrefs(partial: Partial<WalkingPartnerPrefs>) {
    setPrefs((prev) => {
      const next = { ...prev, ...partial };
      saveWalkingPrefs(next);
      return next;
    });
    setSaved(false);
  }

  function toggleWindow(w: WalkingWindow) {
    const has = prefs.windows.includes(w);
    const windows = has
      ? prefs.windows.filter((x) => x !== w)
      : [...prefs.windows, w];
    patchPrefs({ windows: windows.length ? windows : [w] });
  }

  function toggleDay(day: string) {
    setDraft((d) => {
      const has = d.days.includes(day);
      const days = has ? d.days.filter((x) => x !== day) : [...d.days, day];
      return { ...d, days: days.length ? days : [day] };
    });
  }

  function addWalkSchedule() {
    if (!draft.meetPoint.trim()) return;
    const entry: WalkScheduleEntry = {
      ...draft,
      id: uid(),
      meetPoint: draft.meetPoint.trim(),
    };
    persistSchedules([...walkSchedules, entry]);
    setDraft({
      ...DEFAULT_WALK_SCHEDULE,
      id: uid(),
      direction: draft.direction,
      meetPoint: homeArea?.split(",")[0] ?? "",
    });
    setSaved(true);
  }

  function removeSchedule(id: string) {
    persistSchedules(walkSchedules.filter((s) => s.id !== id));
  }

  return (
    <div className="mx-auto flex w-full max-w-[480px] flex-col gap-4 pb-6 lg:max-w-none">
      <header className="text-center lg:text-left">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--color-brand)] uppercase">
          Walking partner
        </p>
        <h2 className="mt-1 font-[family-name:var(--font-display)] text-[1.35rem] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)] lg:text-[1.45rem]">
          Walk together, same corridor
        </h2>
        <p className="mt-1 text-[12px] leading-relaxed text-[var(--color-fg-muted)] lg:text-[13px]">
          Set your walk schedule — others on the same route can match and
          contact you, like seat requests.
        </p>
      </header>

      {/* Corridor */}
      <section className="rounded-[18px] bg-[color-mix(in_srgb,var(--color-brand)_9%,transparent)] px-4 py-3.5 text-center lg:text-left">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-[var(--color-brand)] uppercase lg:justify-start">
          <MapPin className="size-3.5" />
          Corridor
        </p>
        <p className="mt-1.5 text-[15px] font-semibold">{corridorLabel}</p>
      </section>

      {/* Walk schedule builder */}
      <section className="rounded-[20px] border border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[var(--color-bg)] p-4 shadow-sm">
        <p className="flex items-center gap-2 text-[14px] font-semibold">
          <CalendarDays className="size-4 text-[var(--color-brand)]" />
          Your walk schedule
        </p>
        <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
          When & where you walk — partners see this on the map.
        </p>

        <div className="mt-3 grid grid-cols-2 gap-1 rounded-[12px] bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] p-1">
          {(
            [
              ["to_work", "To work", Sun],
              ["from_work", "From work", Moon],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setDraft((d) => ({ ...d, direction: id }))}
              className={[
                "flex items-center justify-center gap-1.5 rounded-[10px] py-2 text-[11px] font-semibold",
                draft.direction === id
                  ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                  : "text-[var(--color-fg-muted)]",
              ].join(" ")}
            >
              <Icon className="size-3.5" />
              {label}
            </button>
          ))}
        </div>

        <label className="mt-3 block">
          <span className="text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
            Meet point
          </span>
          <input
            type="text"
            value={draft.meetPoint}
            onChange={(e) =>
              setDraft((d) => ({ ...d, meetPoint: e.target.value }))
            }
            placeholder="e.g. Malir Cantt Gate 2"
            className="mt-1 w-full rounded-[10px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[var(--color-bg)] px-3 py-2.5 text-[13px] outline-none focus:ring-2 focus:ring-[color-mix(in_srgb,var(--color-brand)_30%,transparent)]"
          />
        </label>

        <label className="mt-3 block">
          <span className="text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
            Walk time
          </span>
          <input
            type="time"
            value={draft.time}
            onChange={(e) => setDraft((d) => ({ ...d, time: e.target.value }))}
            className="mt-1 w-full rounded-[10px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[var(--color-bg)] px-3 py-2.5 text-[13px] font-semibold tabular-nums"
          />
        </label>

        <p className="mt-3 mb-2 text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
          Days
        </p>
        <div className="flex flex-wrap justify-center gap-1 lg:justify-start">
          {WEEK_DAYS.map((day) => {
            const on = draft.days.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={[
                  "min-w-[2.4rem] rounded-[8px] px-2 py-1.5 text-[11px] font-bold",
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

        <Button
          type="button"
          size="sm"
          className="mt-4 w-full"
          onClick={addWalkSchedule}
          disabled={!draft.meetPoint.trim() || !draft.days.length}
        >
          <Plus className="mr-1.5 size-3.5" />
          Add walk schedule
        </Button>

        {walkSchedules.length ? (
          <ul className="mt-4 space-y-2">
            {walkSchedules.map((s) => (
              <li
                key={s.id}
                className="flex items-start gap-2 rounded-[14px] bg-[var(--color-bg-elevated)] px-3 py-2.5 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]"
              >
                <Footprints className="mt-0.5 size-4 shrink-0 text-[var(--color-brand)]" />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold">
                    {s.direction === "to_work" ? "To work" : "From work"} ·{" "}
                    {s.time}
                  </p>
                  <p className="text-[12px] text-[var(--color-fg-muted)]">
                    {s.meetPoint} · {s.days.join(", ")}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Remove"
                  onClick={() => removeSchedule(s.id)}
                  className="shrink-0 rounded-full p-1 text-[var(--color-fg-muted)] hover:bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)]"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {/* Preferences */}
      <section className="rounded-[18px] border border-[color-mix(in_srgb,var(--color-fg)_7%,transparent)] px-4 py-3.5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] font-semibold">Visible to partners</p>
          <button
            type="button"
            role="switch"
            aria-checked={prefs.enabled}
            aria-label="Visible to partners"
            onClick={() => patchPrefs({ enabled: !prefs.enabled })}
            className={[
              "relative h-7 w-12 shrink-0 rounded-full transition",
              prefs.enabled
                ? "bg-[var(--color-brand)]"
                : "bg-[color-mix(in_srgb,var(--color-fg)_15%,transparent)]",
            ].join(" ")}
          >
            <span
              className={[
                "absolute top-0.5 size-6 rounded-full bg-white shadow transition",
                prefs.enabled ? "left-[22px]" : "left-0.5",
              ].join(" ")}
            />
          </button>
        </div>
        <div className="mt-3">
          <p className="mb-1.5 text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
            Max walk (min)
          </p>
          <input
            type="range"
            min={3}
            max={15}
            aria-label="Max walk (minutes)"
            aria-valuetext={`${prefs.maxWalkMinutes} minutes`}
            value={prefs.maxWalkMinutes}
            onChange={(e) =>
              patchPrefs({ maxWalkMinutes: Number(e.target.value) })
            }
            className="w-full accent-[var(--color-brand)]"
          />
          <p className="text-[12px] font-semibold tabular-nums">
            {prefs.maxWalkMinutes} min · ~{prefs.maxWalkMinutes * 75}m radius
          </p>
        </div>
        <div className="mt-3">
          <p className="mb-1.5 text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
            Walking pace
          </p>
          <div className="grid grid-cols-3 gap-1 rounded-[10px] bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] p-1">
            {(
              [
                ["relaxed", "Relaxed"],
                ["normal", "Normal"],
                ["brisk", "Brisk"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => patchPrefs({ pace: id as WalkPace })}
                className={[
                  "rounded-[8px] py-1.5 text-[10px] font-bold",
                  prefs.pace === id
                    ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                    : "text-[var(--color-fg-muted)]",
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Matches */}
      <section>
        <p className="mb-2.5 flex items-center justify-center gap-2 text-[12px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase lg:justify-start">
          <Users className="size-3.5 text-[var(--color-brand)]" />
          {prefs.enabled && walkSchedules.length
            ? "Partners on your schedule"
            : "Add a schedule to see matches"}
        </p>

        {!walkSchedules.length ? (
          <div className="rounded-[16px] bg-[var(--color-bg-elevated)] px-4 py-8 text-center text-[13px] text-[var(--color-fg-muted)] shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
            Post your walk time first — then we match others walking the same
            corridor.
          </div>
        ) : matches.length ? (
          <div className="flex flex-col gap-2.5">
            {matches.map((m) => (
              <article
                key={m.id}
                className="rounded-[18px] border border-[color-mix(in_srgb,var(--color-fg)_7%,transparent)] bg-[var(--color-bg)] px-4 py-3.5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-1.5 text-[15px] font-semibold">
                      {m.name}
                      {m.verified ? (
                        <ShieldCheck className="size-3.5 text-[var(--color-brand)]" />
                      ) : null}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[var(--color-fg-muted)]">
                      {m.corridor}
                    </p>
                  </div>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                    style={{
                      background: `color-mix(in srgb, ${MATCH_CATEGORY_LABELS[m.category].color} 14%, transparent)`,
                      color: MATCH_CATEGORY_LABELS[m.category].color,
                    }}
                  >
                    {MATCH_CATEGORY_LABELS[m.category].label}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)]">
                    <div
                      className="h-full rounded-full bg-[var(--color-brand)] transition-all"
                      style={{ width: `${m.score}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-[var(--color-brand)] tabular-nums">
                    {m.score}%
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-5 gap-0.5">
                  {(
                    [
                      ["Route", m.breakdown.corridor],
                      ["Days", m.breakdown.schedule],
                      ["Walk", m.breakdown.walkDistance],
                      ["Time", m.breakdown.timeWindow],
                      ["Trust", m.breakdown.trust],
                    ] as const
                  ).map(([label, val]) => (
                    <div key={label} className="text-center">
                      <p className="text-[8px] font-semibold text-[var(--color-fg-muted)] uppercase">
                        {label}
                      </p>
                      <p className="text-[10px] font-bold tabular-nums">
                        {val}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-2 py-0.5 font-medium">
                    <Footprints className="mr-0.5 inline size-3" />
                    {m.walkMinutes} min
                  </span>
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-2 py-0.5 font-medium">
                    <Clock3 className="mr-0.5 inline size-3" />
                    {m.meetTime} · {m.window}
                  </span>
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-2 py-0.5 font-medium capitalize">
                    {m.pace} pace
                  </span>
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-2 py-0.5 font-medium">
                    {m.area}
                  </span>
                </div>
                {contactId === m.id ? (
                  <p className="mt-3 rounded-[10px] bg-[color-mix(in_srgb,var(--color-brand)_10%,transparent)] px-3 py-2 text-[12px] text-[var(--color-brand)]">
                    Request sent — chat opens at launch, same as ride requests.
                  </p>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    className="mt-3 h-9 w-full text-[12px]"
                    onClick={() => setContactId(m.id)}
                  >
                    <MessageCircle className="mr-1.5 size-3.5" />
                    Request walk partner
                  </Button>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-[16px] bg-[var(--color-bg-elevated)] px-4 py-6 text-center text-[13px] text-[var(--color-fg-muted)] shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
            No matches yet — try widening walk time or different days.
          </div>
        )}
      </section>

      {saved ? (
        <p className="text-center text-[12px] font-medium text-[var(--color-brand)]">
          Walk schedule saved · visible on map
        </p>
      ) : null}

      <p className="text-center text-[11px] text-[var(--color-fg-muted)]">
        {displayName?.split(" ")[0] ?? "You"} & partners walk the corridor
        before the Captain arrives
      </p>
    </div>
  );
}
