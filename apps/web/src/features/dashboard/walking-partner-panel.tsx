"use client";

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

  const firstName = displayName?.split(" ")[0] ?? "You";
  const field =
    "mt-1.5 h-11 w-full rounded-[14px] bg-[var(--color-bg-elevated)] px-3.5 text-[14px] text-[var(--color-fg)] ring-1 ring-[var(--color-border)] outline-none placeholder:text-[var(--color-fg-muted)] focus:ring-2 focus:ring-[var(--cc-color-3)]";
  const label =
    "text-[11px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase";

  return (
    <div className="mx-auto flex w-full max-w-[480px] flex-col gap-4 pb-6 lg:max-w-none">
      <header>
        <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--cc-color-3)] uppercase">
          Walking partner
        </p>
        <h2 className="mt-1 font-[family-name:var(--font-display)] text-[1.45rem] leading-tight font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
          Walk together, same corridor
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
          Post when you walk. People on the same stretch can find you and ask to
          join, the same way seat requests work.
        </p>
      </header>

      {/* Corridor */}
      <section className="relative overflow-hidden rounded-[22px] bg-[linear-gradient(135deg,var(--cc-color-3),var(--cc-color-1))] px-4 py-4 text-white shadow-[0_18px_40px_-24px_rgba(2,88,51,0.8)]">
        <svg
          aria-hidden
          viewBox="0 0 200 60"
          className="pointer-events-none absolute -right-4 bottom-0 h-16 w-48 opacity-30"
        >
          <path
            d="M2 50 C40 10, 80 60, 120 26 S180 10, 198 30"
            fill="none"
            stroke="white"
            strokeWidth="2"
            strokeDasharray="5 6"
            className="animate-[cc-dash_6s_linear_infinite]"
          />
        </svg>
        <div className="relative flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25">
            <Footprints className="size-5 animate-[cc-float_3.2s_ease-in-out_infinite]" />
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-white/75 uppercase">
              <MapPin className="size-3.5" />
              Your corridor
            </p>
            <p className="mt-0.5 truncate font-[family-name:var(--font-display)] text-[16px] font-bold">
              {corridorLabel}
            </p>
          </div>
        </div>
      </section>

      {/* Walk schedule builder */}
      <section className="rounded-[22px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_16px_36px_-28px_rgba(2,40,24,0.55)] ring-1 ring-[var(--color-border)]">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)] text-[var(--cc-color-3)]">
            <CalendarDays className="size-[18px]" />
          </span>
          <div>
            <p className="font-[family-name:var(--font-display)] text-[15px] font-bold text-[var(--cc-color-1)]">
              Your walk schedule
            </p>
            <p className="mt-0.5 text-[12.5px] text-[var(--color-fg-muted)]">
              When and where you walk. Partners see this on the map.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-1 rounded-full bg-[var(--color-bg-muted)] p-1">
          {(
            [
              ["to_work", "To work", Sun],
              ["from_work", "From work", Moon],
            ] as const
          ).map(([id, text, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setDraft((d) => ({ ...d, direction: id }))}
              aria-pressed={draft.direction === id}
              className={[
                "flex items-center justify-center gap-1.5 rounded-full py-2 text-[12.5px] font-semibold transition-all",
                draft.direction === id
                  ? "bg-[var(--cc-color-1)] text-white shadow-[0_8px_18px_-10px_rgba(2,88,51,0.9)]"
                  : "text-[var(--color-fg-muted)] hover:text-[var(--cc-color-1)]",
              ].join(" ")}
            >
              <Icon className="size-3.5" />
              {text}
            </button>
          ))}
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-[1fr_9rem]">
          <label className="block">
            <span className={label}>Meet point</span>
            <input
              type="text"
              value={draft.meetPoint}
              onChange={(e) =>
                setDraft((d) => ({ ...d, meetPoint: e.target.value }))
              }
              placeholder="e.g. Malir Cantt Gate 2"
              className={field}
            />
          </label>
          <label className="block">
            <span className={label}>Walk time</span>
            <input
              type="time"
              value={draft.time}
              onChange={(e) =>
                setDraft((d) => ({ ...d, time: e.target.value }))
              }
              className={`${field} font-semibold tabular-nums`}
            />
          </label>
        </div>

        <p className={`mt-3 mb-2 ${label}`}>Days</p>
        <div className="grid grid-cols-7 gap-1.5">
          {WEEK_DAYS.map((day) => {
            const on = draft.days.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                aria-pressed={on}
                className={[
                  "grid aspect-square place-items-center rounded-full text-[11.5px] font-bold transition-all active:scale-95",
                  on
                    ? "bg-[var(--cc-color-3)] text-white shadow-[0_6px_14px_-8px_rgba(0,158,70,0.9)]"
                    : "bg-[var(--color-bg-muted)] text-[var(--color-fg-muted)] hover:text-[var(--cc-color-1)]",
                ].join(" ")}
              >
                {day.slice(0, 2)}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={addWalkSchedule}
          disabled={!draft.meetPoint.trim() || !draft.days.length}
          className="group mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--cc-color-3)] text-[14px] font-semibold text-white transition-colors hover:bg-[var(--cc-color-1)] disabled:opacity-50"
        >
          <Plus className="size-4 transition-transform group-hover:rotate-90" />
          Add walk schedule
        </button>

        {walkSchedules.length ? (
          <ul className="mt-4 space-y-2">
            {walkSchedules.map((s) => (
              <li
                key={s.id}
                className="flex items-center gap-3 rounded-[16px] bg-[var(--color-bg)] px-3 py-2.5 ring-1 ring-[var(--color-border)]"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)] text-[var(--cc-color-3)]">
                  {s.direction === "to_work" ? (
                    <Sun className="size-4" />
                  ) : (
                    <Moon className="size-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold text-[var(--cc-color-1)]">
                    {s.direction === "to_work" ? "To work" : "From work"} ·{" "}
                    <span className="tabular-nums">{s.time}</span>
                  </p>
                  <p className="truncate text-[12px] text-[var(--color-fg-muted)]">
                    {s.meetPoint} · {s.days.join(", ")}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Remove walk schedule"
                  onClick={() => removeSchedule(s.id)}
                  className="grid size-8 shrink-0 place-items-center rounded-full text-[var(--color-fg-muted)] transition-colors hover:bg-[color-mix(in_srgb,var(--color-danger)_10%,transparent)] hover:text-[var(--color-danger)]"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {/* Preferences */}
      <section className="rounded-[22px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_16px_36px_-28px_rgba(2,40,24,0.55)] ring-1 ring-[var(--color-border)]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[14px] font-semibold text-[var(--cc-color-1)]">
              Visible to partners
            </p>
            <p className="text-[12px] text-[var(--color-fg-muted)]">
              {prefs.enabled
                ? "People on your corridor can find you."
                : "Hidden. Nobody sees your walks."}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={prefs.enabled}
            aria-label="Visible to partners"
            onClick={() => patchPrefs({ enabled: !prefs.enabled })}
            className={[
              "relative h-7 w-12 shrink-0 rounded-full transition-colors",
              prefs.enabled
                ? "bg-[var(--cc-color-3)]"
                : "bg-[color-mix(in_srgb,var(--color-fg)_18%,transparent)]",
            ].join(" ")}
          >
            <span
              className={[
                "absolute top-0.5 size-6 rounded-full bg-white shadow transition-all",
                prefs.enabled ? "left-[22px]" : "left-0.5",
              ].join(" ")}
            />
          </button>
        </div>

        <div className="mt-4 border-t border-[var(--color-border)] pt-4">
          <div className="flex items-baseline justify-between">
            <p className={label}>Longest walk</p>
            <p className="text-[12.5px] font-semibold text-[var(--cc-color-1)] tabular-nums">
              {prefs.maxWalkMinutes} min · about {prefs.maxWalkMinutes * 75}m
            </p>
          </div>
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
            className="mt-2 w-full accent-[var(--cc-color-3)]"
          />
        </div>

        <div className="mt-3">
          <p className={`mb-2 ${label}`}>Walking pace</p>
          <div className="grid grid-cols-3 gap-1 rounded-full bg-[var(--color-bg-muted)] p-1">
            {(
              [
                ["relaxed", "Relaxed"],
                ["normal", "Normal"],
                ["brisk", "Brisk"],
              ] as const
            ).map(([id, text]) => (
              <button
                key={id}
                type="button"
                aria-pressed={prefs.pace === id}
                onClick={() => patchPrefs({ pace: id as WalkPace })}
                className={[
                  "rounded-full py-1.5 text-[12px] font-semibold transition-all",
                  prefs.pace === id
                    ? "bg-[var(--color-bg-elevated)] text-[var(--cc-color-1)] shadow-[0_4px_12px_-6px_rgba(2,40,24,0.5)]"
                    : "text-[var(--color-fg-muted)] hover:text-[var(--cc-color-1)]",
                ].join(" ")}
              >
                {text}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Matches */}
      <section>
        <p className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-[var(--color-fg-muted)] uppercase">
          <Users className="size-3.5 text-[var(--cc-color-3)]" />
          {prefs.enabled && walkSchedules.length
            ? "Partners on your schedule"
            : "Partners"}
        </p>

        {!walkSchedules.length ? (
          <div className="flex flex-col items-center rounded-[22px] border border-dashed border-[var(--color-border-strong)] px-5 py-7 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)] text-[var(--cc-color-3)]">
              <Footprints className="size-5 animate-[cc-float_3.2s_ease-in-out_infinite]" />
            </span>
            <p className="mt-3 text-[14px] font-semibold text-[var(--cc-color-1)]">
              Post your walk first
            </p>
            <p className="mt-1 max-w-[18rem] text-[12.5px] leading-relaxed text-[var(--color-fg-muted)]">
              Once your time is up, we show people walking the same stretch.
            </p>
          </div>
        ) : matches.length ? (
          <div className="flex flex-col gap-2.5">
            {matches.map((m) => {
              const tone = MATCH_CATEGORY_LABELS[m.category];
              return (
                <article
                  key={m.id}
                  className="rounded-[22px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_16px_36px_-28px_rgba(2,40,24,0.55)] ring-1 ring-[var(--color-border)] transition-transform hover:-translate-y-0.5"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="relative grid size-12 shrink-0 place-items-center rounded-full"
                      style={{
                        background: `conic-gradient(var(--cc-color-3) ${m.score * 3.6}deg, color-mix(in srgb, var(--color-fg) 8%, transparent) 0)`,
                      }}
                    >
                      <span className="grid size-10 place-items-center rounded-full bg-[var(--color-bg-elevated)] text-[11.5px] font-bold text-[var(--cc-color-1)] tabular-nums">
                        {m.score}%
                      </span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--cc-color-1)]">
                        <span className="truncate">{m.name}</span>
                        {m.verified ? (
                          <ShieldCheck className="size-4 shrink-0 text-[var(--cc-color-3)]" />
                        ) : null}
                      </p>
                      <p className="truncate text-[12px] text-[var(--color-fg-muted)]">
                        {m.corridor}
                      </p>
                    </div>
                    <span
                      className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase"
                      style={{
                        background: `color-mix(in srgb, ${tone.color} 14%, transparent)`,
                        color: tone.color,
                      }}
                    >
                      {tone.label}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-5 gap-1 rounded-[14px] bg-[var(--color-bg-muted)] px-2 py-2">
                    {(
                      [
                        ["Route", m.breakdown.corridor],
                        ["Days", m.breakdown.schedule],
                        ["Walk", m.breakdown.walkDistance],
                        ["Time", m.breakdown.timeWindow],
                        ["Trust", m.breakdown.trust],
                      ] as const
                    ).map(([name, val]) => (
                      <div key={name} className="text-center">
                        <p className="text-[9px] font-semibold tracking-wide text-[var(--color-fg-muted)] uppercase">
                          {name}
                        </p>
                        <p className="text-[12px] font-bold text-[var(--cc-color-1)] tabular-nums">
                          {val}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5 text-[11.5px] font-medium text-[var(--color-fg-secondary)]">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-bg-muted)] px-2.5 py-1">
                      <Footprints className="size-3" />
                      {m.walkMinutes} min
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-bg-muted)] px-2.5 py-1">
                      <Clock3 className="size-3" />
                      {m.meetTime} · {m.window}
                    </span>
                    <span className="rounded-full bg-[var(--color-bg-muted)] px-2.5 py-1 capitalize">
                      {m.pace} pace
                    </span>
                    <span className="rounded-full bg-[var(--color-bg-muted)] px-2.5 py-1">
                      {m.area}
                    </span>
                  </div>

                  {contactId === m.id ? (
                    <p className="mt-3 flex items-center gap-2 rounded-[14px] bg-[color-mix(in_srgb,var(--cc-color-2)_18%,transparent)] px-3 py-2.5 text-[12.5px] font-medium text-[var(--cc-color-1)]">
                      <ShieldCheck className="size-4 shrink-0 text-[var(--cc-color-3)]" />
                      Request sent. Chat opens at launch, same as ride requests.
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setContactId(m.id)}
                      className="group mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[var(--cc-color-1)] text-[13px] font-semibold text-white transition-colors hover:bg-[var(--cc-color-3)]"
                    >
                      <MessageCircle className="size-4 transition-transform group-hover:-rotate-12" />
                      Ask to walk together
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-[22px] border border-dashed border-[var(--color-border-strong)] px-5 py-6 text-center text-[13px] text-[var(--color-fg-muted)]">
            Nobody on your times yet. Try a wider walk or a few more days.
          </div>
        )}
      </section>

      {saved ? (
        <p className="text-center text-[12.5px] font-medium text-[var(--cc-color-3)]">
          Walk saved. It&apos;s on the map now.
        </p>
      ) : null}

      <p className="text-center text-[11.5px] text-[var(--color-fg-muted)]">
        {firstName} and partners walk the corridor before the Captain arrives.
      </p>
    </div>
  );
}
