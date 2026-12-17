"use client";

import { Button } from "@commucircle/ui";
import {
  BadgeCheck,
  Car,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileText,
  MapPin,
  ShieldCheck,
  Star,
  UserRound,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  DEFAULT_HIRE_DRIVER_REQUEST,
  HIRE_DRIVER_REQUIREMENTS,
  WEEK_DAYS,
  loadHireDriverRequest,
  matchDriversForHire,
  saveHireDriverRequest,
  type HireDriverRequest,
} from "@/features/dashboard/hire-driver-logic";
import type { FixedSchedule } from "@/features/onboarding/types";

type HireDriverPanelProps = {
  homeArea: string | null;
  workArea: string | null;
  schedules: FixedSchedule[];
  displayName?: string;
};

const STEPS = [
  "Your car",
  "Route & shift",
  "Requirements",
  "Compensation",
  "Review",
] as const;

const inputClass =
  "mt-1 w-full rounded-[10px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[var(--color-bg)] px-3 py-2.5 text-[13px] outline-none focus:ring-2 focus:ring-[color-mix(in_srgb,var(--color-brand)_30%,transparent)]";

export function HireDriverPanel({
  homeArea,
  workArea,
  schedules,
  displayName,
}: HireDriverPanelProps) {
  const [step, setStep] = useState(0);
  const [req, setReq] = useState<HireDriverRequest>(
    DEFAULT_HIRE_DRIVER_REQUEST,
  );
  const [saved, setSaved] = useState(false);
  const [contactId, setContactId] = useState<string | null>(null);

  useEffect(() => {
    const loaded = loadHireDriverRequest();
    setReq({
      ...loaded,
      routeFrom: loaded.routeFrom || homeArea?.split(",")[0] || "",
      routeTo: loaded.routeTo || workArea?.split(",")[0] || "",
    });
  }, [homeArea, workArea]);

  const matches = useMemo(
    () =>
      req.enabled && req.routeFrom && req.routeTo
        ? matchDriversForHire({
            request: req,
            homeArea,
            workArea,
            schedules,
          })
        : [],
    [req, homeArea, workArea, schedules],
  );

  function patch(partial: Partial<HireDriverRequest>) {
    setReq((prev) => {
      const next = { ...prev, ...partial };
      saveHireDriverRequest(next);
      return next;
    });
    setSaved(false);
  }

  function toggleDay(day: string) {
    const has = req.days.includes(day);
    const days = has ? req.days.filter((d) => d !== day) : [...req.days, day];
    patch({ days: days.length ? days : [day] });
  }

  function publish() {
    patch({ enabled: true });
    setSaved(true);
    window.dispatchEvent(new Event("cc-hire-driver-updated"));
  }

  const categoryLabel = (c: string) =>
    c === "ideal" ? "Ideal fit" : c === "strong" ? "Strong fit" : "Available";

  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col gap-4 pb-8 lg:max-w-none">
      <header className="text-center lg:text-left">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--color-brand)] uppercase">
          Hire a driver
        </p>
        <h2 className="mt-1 font-[family-name:var(--font-display)] text-[1.35rem] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
          Own a car? Hire a professional driver
        </h2>
        <p className="mt-1 text-[12px] leading-relaxed text-[var(--color-fg-muted)] lg:text-[13px]">
          Post your route, shift, and requirements — we match verified drivers
          for your daily commute.
        </p>
      </header>

      {/* Step indicator */}
      <div className="flex gap-1 overflow-x-auto pb-1">
        {STEPS.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(i)}
            className={[
              "shrink-0 rounded-full px-3 py-1.5 text-[10px] font-bold tracking-[0.08em] uppercase",
              step === i
                ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg-muted)]",
            ].join(" ")}
          >
            {i + 1}. {label}
          </button>
        ))}
      </div>

      {step === 0 ? (
        <section className="rounded-[20px] border border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[var(--color-bg)] p-4 shadow-sm">
          <p className="flex items-center gap-2 text-[14px] font-semibold">
            <Car className="size-4 text-[var(--color-brand)]" />
            Your vehicle
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
                Make
              </span>
              <input
                className={inputClass}
                value={req.vehicleMake}
                onChange={(e) => patch({ vehicleMake: e.target.value })}
                placeholder="Toyota"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
                Model
              </span>
              <input
                className={inputClass}
                value={req.vehicleModel}
                onChange={(e) => patch({ vehicleModel: e.target.value })}
                placeholder="Corolla"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
                Year
              </span>
              <input
                className={inputClass}
                value={req.vehicleYear}
                onChange={(e) => patch({ vehicleYear: e.target.value })}
                placeholder="2020"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
                Registration #
              </span>
              <input
                className={inputClass}
                value={req.registrationNumber}
                onChange={(e) => patch({ registrationNumber: e.target.value })}
                placeholder="ABC-1234"
              />
            </label>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-1 rounded-[12px] bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] p-1">
            {(
              [
                ["manual", "Manual"],
                ["automatic", "Automatic"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => patch({ transmission: id })}
                className={[
                  "rounded-[10px] py-2 text-[11px] font-semibold",
                  req.transmission === id
                    ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                    : "text-[var(--color-fg-muted)]",
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {step === 1 ? (
        <section className="rounded-[20px] border border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[var(--color-bg)] p-4 shadow-sm">
          <p className="flex items-center gap-2 text-[14px] font-semibold">
            <MapPin className="size-4 text-[var(--color-brand)]" />
            Route & shift
          </p>
          <div className="mt-3 grid gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
                From
              </span>
              <input
                className={inputClass}
                value={req.routeFrom}
                onChange={(e) => patch({ routeFrom: e.target.value })}
                placeholder="Home area"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
                To
              </span>
              <input
                className={inputClass}
                value={req.routeTo}
                onChange={(e) => patch({ routeTo: e.target.value })}
                placeholder="Work / office"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
                  Shift start
                </span>
                <input
                  type="time"
                  className={inputClass}
                  value={req.shiftStart}
                  onChange={(e) => patch({ shiftStart: e.target.value })}
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
                  Shift end
                </span>
                <input
                  type="time"
                  className={inputClass}
                  value={req.shiftEnd}
                  onChange={(e) => patch({ shiftEnd: e.target.value })}
                />
              </label>
            </div>
          </div>
          <p className="mt-3 mb-2 text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
            Working days
          </p>
          <div className="flex flex-wrap gap-1">
            {WEEK_DAYS.map((day) => {
              const on = req.days.includes(day);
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
        </section>
      ) : null}

      {step === 2 ? (
        <section className="rounded-[20px] border border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[var(--color-bg)] p-4 shadow-sm">
          <p className="flex items-center gap-2 text-[14px] font-semibold">
            <ShieldCheck className="size-4 text-[var(--color-brand)]" />
            Driver requirements
          </p>
          <label className="mt-3 block">
            <span className="text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
              Min. experience (years)
            </span>
            <input
              type="range"
              min={1}
              max={15}
              value={req.minExperienceYears}
              onChange={(e) =>
                patch({ minExperienceYears: Number(e.target.value) })
              }
              className="mt-1 w-full accent-[var(--color-brand)]"
            />
            <p className="text-[12px] font-semibold">
              {req.minExperienceYears}+ years
            </p>
          </label>
          <div className="mt-3 grid grid-cols-3 gap-1 rounded-[12px] bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] p-1">
            {(
              [
                ["LTV", "LTV"],
                ["HTV", "HTV"],
                ["any", "Any"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => patch({ licenseClass: id })}
                className={[
                  "rounded-[10px] py-2 text-[11px] font-semibold",
                  req.licenseClass === id
                    ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                    : "text-[var(--color-fg-muted)]",
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="mt-4 flex items-center justify-between gap-3">
            <span className="text-[13px] font-medium">
              Police verification required
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={req.backgroundCheck}
              onClick={() => patch({ backgroundCheck: !req.backgroundCheck })}
              className={[
                "relative h-7 w-12 shrink-0 rounded-full transition",
                req.backgroundCheck
                  ? "bg-[var(--color-brand)]"
                  : "bg-[color-mix(in_srgb,var(--color-fg)_15%,transparent)]",
              ].join(" ")}
            >
              <span
                className={[
                  "absolute top-0.5 size-6 rounded-full bg-white shadow transition",
                  req.backgroundCheck ? "left-[22px]" : "left-0.5",
                ].join(" ")}
              />
            </button>
          </label>
          <label className="mt-3 block">
            <span className="text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
              Notes for drivers
            </span>
            <textarea
              className={`${inputClass} min-h-[72px] resize-none`}
              value={req.note}
              onChange={(e) => patch({ note: e.target.value })}
              placeholder="e.g. Must know Defence / Clifton routes, no smoking in car"
            />
          </label>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="rounded-[20px] border border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[var(--color-bg)] p-4 shadow-sm">
          <p className="flex items-center gap-2 text-[14px] font-semibold">
            <Wallet className="size-4 text-[var(--color-brand)]" />
            Compensation
          </p>
          <div className="mt-3 grid grid-cols-3 gap-1 rounded-[12px] bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] p-1">
            {(
              [
                ["monthly", "Monthly"],
                ["per_trip", "Per trip"],
                ["hybrid", "Hybrid"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => patch({ compensation: id })}
                className={[
                  "rounded-[10px] py-2 text-[10px] font-semibold",
                  req.compensation === id
                    ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                    : "text-[var(--color-fg-muted)]",
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
                Budget min (PKR)
              </span>
              <input
                type="number"
                className={inputClass}
                value={req.budgetMin}
                onChange={(e) => patch({ budgetMin: Number(e.target.value) })}
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
                Budget max (PKR)
              </span>
              <input
                type="number"
                className={inputClass}
                value={req.budgetMax}
                onChange={(e) => patch({ budgetMax: Number(e.target.value) })}
              />
            </label>
          </div>
          <label className="mt-4 flex items-center justify-between gap-3">
            <span className="text-[13px] font-medium">
              Fuel included in salary
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={req.fuelIncluded}
              onClick={() => patch({ fuelIncluded: !req.fuelIncluded })}
              className={[
                "relative h-7 w-12 shrink-0 rounded-full transition",
                req.fuelIncluded
                  ? "bg-[var(--color-brand)]"
                  : "bg-[color-mix(in_srgb,var(--color-fg)_15%,transparent)]",
              ].join(" ")}
            >
              <span
                className={[
                  "absolute top-0.5 size-6 rounded-full bg-white shadow transition",
                  req.fuelIncluded ? "left-[22px]" : "left-0.5",
                ].join(" ")}
              />
            </button>
          </label>
        </section>
      ) : null}

      {step === 4 ? (
        <>
          <section className="rounded-[18px] bg-[color-mix(in_srgb,var(--color-brand)_9%,transparent)] px-4 py-3.5">
            <p className="text-[11px] font-semibold tracking-[0.12em] text-[var(--color-brand)] uppercase">
              Summary
            </p>
            <p className="mt-1.5 text-[15px] font-semibold">
              {req.vehicleMake || "Your car"}{" "}
              {req.vehicleModel ? req.vehicleModel : ""} ·{" "}
              {req.routeFrom || "—"} → {req.routeTo || "—"}
            </p>
            <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
              {req.shiftStart}–{req.shiftEnd} · {req.days.join(", ")} · PKR{" "}
              {req.budgetMin.toLocaleString()}–{req.budgetMax.toLocaleString()}
              /mo
            </p>
          </section>

          <section className="rounded-[18px] border border-[color-mix(in_srgb,var(--color-fg)_7%,transparent)] px-4 py-3.5">
            <p className="flex items-center gap-2 text-[13px] font-semibold">
              <FileText className="size-4 text-[var(--color-brand)]" />
              What you&apos;ll need
            </p>
            <div className="mt-3 flex flex-col gap-3">
              {HIRE_DRIVER_REQUIREMENTS.map((block) => (
                <div key={block.id}>
                  <p className="text-[12px] font-bold">{block.title}</p>
                  <ul className="mt-1 space-y-0.5 text-[11px] text-[var(--color-fg-muted)]">
                    {block.items.map((item) => (
                      <li key={item} className="flex gap-1.5">
                        <CheckCircle2 className="mt-0.5 size-3 shrink-0 text-[var(--color-brand)]" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <Button type="button" className="w-full" onClick={publish}>
            Publish driver request
          </Button>
        </>
      ) : null}

      {step < 4 ? (
        <Button
          type="button"
          className="w-full"
          onClick={() => setStep((s) => Math.min(4, s + 1))}
        >
          Continue
          <ChevronRight className="ml-1.5 size-4" />
        </Button>
      ) : null}

      {/* Matched drivers */}
      {req.enabled && matches.length ? (
        <section>
          <p className="mb-2.5 flex items-center gap-2 text-[12px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
            <UserRound className="size-3.5 text-[var(--color-brand)]" />
            Matched drivers ({matches.length})
          </p>
          <div className="flex flex-col gap-2.5">
            {matches.map((d) => (
              <article
                key={d.id}
                className="rounded-[18px] border border-[color-mix(in_srgb,var(--color-fg)_7%,transparent)] bg-[var(--color-bg)] px-4 py-3.5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-1.5 text-[15px] font-semibold">
                      {d.name}
                      {d.verified ? (
                        <BadgeCheck className="size-3.5 text-[var(--color-brand)]" />
                      ) : null}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[12px] text-[var(--color-fg-muted)]">
                      <Star className="size-3 fill-amber-400 text-amber-400" />
                      {d.rating} · {d.tripsCompleted} trips ·{" "}
                      {d.experienceYears} yrs
                    </p>
                  </div>
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-brand)] uppercase">
                    {categoryLabel(d.category)}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-2 py-0.5 font-medium">
                    PKR {d.expectedSalary.toLocaleString()}/mo
                  </span>
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-2 py-0.5 font-medium">
                    {d.licenseClass} · {d.transmission}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-5 gap-0.5">
                  {(
                    [
                      ["Corridor", d.breakdown.corridor],
                      ["Schedule", d.breakdown.schedule],
                      ["Experience", d.breakdown.experience],
                      ["Budget", d.breakdown.budget],
                      ["Trust", d.breakdown.trust],
                    ] as const
                  ).map(([label, val]) => (
                    <div key={label} className="text-center">
                      <div
                        className="mx-auto h-1 max-w-[40px] rounded-full bg-[color-mix(in_srgb,var(--color-brand)_20%,transparent)]"
                        style={{
                          background: `linear-gradient(to right, var(--color-brand) ${val}%, transparent ${val}%)`,
                        }}
                      />
                      <p className="mt-0.5 text-[8px] font-semibold text-[var(--color-fg-muted)] uppercase">
                        {label}
                      </p>
                    </div>
                  ))}
                </div>
                {contactId === d.id ? (
                  <p className="mt-3 rounded-[10px] bg-[color-mix(in_srgb,var(--color-brand)_10%,transparent)] px-3 py-2 text-[12px] text-[var(--color-brand)]">
                    Interest sent — driver will review your request at launch.
                  </p>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    className="mt-3 h-9 w-full text-[12px]"
                    onClick={() => setContactId(d.id)}
                  >
                    Request this driver
                  </Button>
                )}
              </article>
            ))}
          </div>
        </section>
      ) : req.enabled ? (
        <div className="rounded-[16px] bg-[var(--color-bg-elevated)] px-4 py-6 text-center text-[13px] text-[var(--color-fg-muted)] shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
          No drivers match yet — widen budget or adjust shift days.
        </div>
      ) : null}

      {saved ? (
        <p className="text-center text-[12px] font-medium text-[var(--color-brand)]">
          Request published · visible on map
        </p>
      ) : null}

      <p className="text-center text-[11px] text-[var(--color-fg-muted)]">
        {displayName?.split(" ")[0] ?? "You"} · car owner hiring a verified
        driver
      </p>
    </div>
  );
}
