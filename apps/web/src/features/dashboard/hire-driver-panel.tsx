"use client";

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
  "mt-1.5 h-11 w-full rounded-[14px] bg-[var(--color-bg-elevated)] px-3.5 text-[14px] text-[var(--color-fg)] ring-1 ring-[var(--color-border)] outline-none placeholder:text-[var(--color-fg-muted)] focus:ring-2 focus:ring-[var(--cc-color-3)]";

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
      <header>
        <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--cc-color-3)] uppercase">
          Hire a driver
        </p>
        <h2 className="mt-1 font-[family-name:var(--font-display)] text-[1.45rem] leading-tight font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
          Own a car? Hire a professional driver
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
          Tell us your car, your route and your shift. We match you with
          verified drivers who already know the road.
        </p>
      </header>

      {/* Step indicator */}
      <nav aria-label="Request steps" className="relative">
        <div
          aria-hidden
          className="absolute top-4 right-4 left-4 h-0.5 rounded-full bg-[var(--color-border)]"
        />
        <div
          aria-hidden
          className="absolute top-4 left-4 h-0.5 rounded-full bg-[var(--cc-color-3)] transition-all duration-500"
          style={{
            width: `calc((100% - 2rem) * ${step / (STEPS.length - 1)})`,
          }}
        />
        <ol className="relative flex justify-between">
          {STEPS.map((name, i) => {
            const done = i < step;
            const on = i === step;
            return (
              <li key={name} className="flex w-16 flex-col items-center">
                <button
                  type="button"
                  onClick={() => setStep(i)}
                  aria-current={on ? "step" : undefined}
                  aria-label={`Step ${i + 1}: ${name}`}
                  className={[
                    "grid size-8 place-items-center rounded-full text-[12px] font-bold transition-all",
                    on
                      ? "scale-110 bg-[var(--cc-color-1)] text-white shadow-[0_8px_18px_-8px_rgba(2,88,51,0.9)] ring-4 ring-[color-mix(in_srgb,var(--cc-color-2)_30%,transparent)]"
                      : done
                        ? "bg-[var(--cc-color-3)] text-white"
                        : "bg-[var(--color-bg-elevated)] text-[var(--color-fg-muted)] ring-1 ring-[var(--color-border-strong)]",
                  ].join(" ")}
                >
                  {done ? <CheckCircle2 className="size-4" /> : i + 1}
                </button>
                <span
                  className={[
                    "mt-1.5 text-center text-[10.5px] leading-tight font-semibold whitespace-nowrap md:whitespace-normal",
                    on
                      ? "text-[var(--cc-color-1)]"
                      : "hidden text-[var(--color-fg-muted)] md:block",
                  ].join(" ")}
                >
                  {name}
                </span>
              </li>
            );
          })}
        </ol>
      </nav>

      {step === 0 ? (
        <section className="rounded-[22px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_16px_36px_-28px_rgba(2,40,24,0.55)] ring-1 ring-[var(--color-border)] md:p-5">
          <p className="flex items-center gap-3 font-[family-name:var(--font-display)] text-[15px] font-bold text-[var(--cc-color-1)]">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)] text-[var(--cc-color-3)]">
              <Car className="size-[18px]" />
            </span>
            Your vehicle
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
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
              <span className="text-[11px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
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
              <span className="text-[11px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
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
              <span className="text-[11px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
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
          <div className="mt-3 grid grid-cols-2 gap-1 rounded-full bg-[var(--color-bg-muted)] p-1">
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
                  "rounded-full py-2 text-[12.5px] font-semibold transition-all",
                  req.transmission === id
                    ? "bg-[var(--cc-color-1)] text-white shadow-[0_8px_18px_-10px_rgba(2,88,51,0.9)]"
                    : "text-[var(--color-fg-muted)] hover:text-[var(--cc-color-1)]",
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {step === 1 ? (
        <section className="rounded-[22px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_16px_36px_-28px_rgba(2,40,24,0.55)] ring-1 ring-[var(--color-border)] md:p-5">
          <p className="flex items-center gap-3 font-[family-name:var(--font-display)] text-[15px] font-bold text-[var(--cc-color-1)]">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)] text-[var(--cc-color-3)]">
              <MapPin className="size-[18px]" />
            </span>
            Route & shift
          </p>
          <div className="mt-3 grid gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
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
              <span className="text-[11px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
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
                <span className="text-[11px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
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
                <span className="text-[11px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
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
          <div className="grid grid-cols-7 gap-1.5">
            {WEEK_DAYS.map((day) => {
              const on = req.days.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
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
        </section>
      ) : null}

      {step === 2 ? (
        <section className="rounded-[22px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_16px_36px_-28px_rgba(2,40,24,0.55)] ring-1 ring-[var(--color-border)] md:p-5">
          <p className="flex items-center gap-3 font-[family-name:var(--font-display)] text-[15px] font-bold text-[var(--cc-color-1)]">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)] text-[var(--cc-color-3)]">
              <ShieldCheck className="size-[18px]" />
            </span>
            Driver requirements
          </p>
          <label className="mt-3 block">
            <span className="text-[11px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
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
              className="mt-1 w-full accent-[var(--cc-color-3)]"
            />
            <p className="text-[12px] font-semibold">
              {req.minExperienceYears}+ years
            </p>
          </label>
          <div className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-[var(--color-bg-muted)] p-1">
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
                  "rounded-full py-2 text-[12.5px] font-semibold transition-all",
                  req.licenseClass === id
                    ? "bg-[var(--cc-color-1)] text-white shadow-[0_8px_18px_-10px_rgba(2,88,51,0.9)]"
                    : "text-[var(--color-fg-muted)] hover:text-[var(--cc-color-1)]",
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="mt-4 flex items-center justify-between gap-3">
            <span className="text-[13.5px] font-semibold text-[var(--cc-color-1)]">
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
                  ? "bg-[var(--cc-color-3)]"
                  : "bg-[color-mix(in_srgb,var(--color-fg)_18%,transparent)]",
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
            <span className="text-[11px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
              Notes for drivers
            </span>
            <textarea
              className={`${inputClass} h-auto min-h-[80px] resize-none py-3`}
              value={req.note}
              onChange={(e) => patch({ note: e.target.value })}
              placeholder="e.g. Must know Defence / Clifton routes, no smoking in car"
            />
          </label>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="rounded-[22px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_16px_36px_-28px_rgba(2,40,24,0.55)] ring-1 ring-[var(--color-border)] md:p-5">
          <p className="flex items-center gap-3 font-[family-name:var(--font-display)] text-[15px] font-bold text-[var(--cc-color-1)]">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)] text-[var(--cc-color-3)]">
              <Wallet className="size-[18px]" />
            </span>
            Compensation
          </p>
          <div className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-[var(--color-bg-muted)] p-1">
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
                  "rounded-full py-2 text-[12.5px] font-semibold transition-all",
                  req.compensation === id
                    ? "bg-[var(--cc-color-1)] text-white shadow-[0_8px_18px_-10px_rgba(2,88,51,0.9)]"
                    : "text-[var(--color-fg-muted)] hover:text-[var(--cc-color-1)]",
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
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
              <span className="text-[11px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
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
            <span className="text-[13.5px] font-semibold text-[var(--cc-color-1)]">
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
                  ? "bg-[var(--cc-color-3)]"
                  : "bg-[color-mix(in_srgb,var(--color-fg)_18%,transparent)]",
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
          <section className="relative overflow-hidden rounded-[22px] bg-[linear-gradient(135deg,var(--cc-color-3),var(--cc-color-1))] px-5 py-4 text-white shadow-[0_18px_40px_-24px_rgba(2,88,51,0.8)]">
            <Car
              aria-hidden
              className="absolute -right-3 -bottom-4 size-24 text-white/10"
            />
            <p className="relative text-[11px] font-semibold tracking-[0.14em] text-white/75 uppercase">
              Your request
            </p>
            <p className="relative mt-1.5 font-[family-name:var(--font-display)] text-[16px] font-bold">
              {req.vehicleMake || "Your car"}{" "}
              {req.vehicleModel ? req.vehicleModel : ""} ·{" "}
              {req.routeFrom || "—"} → {req.routeTo || "—"}
            </p>
            <p className="relative mt-1 text-[12.5px] text-white/80">
              {req.shiftStart}–{req.shiftEnd} · {req.days.join(", ")} · PKR{" "}
              {req.budgetMin.toLocaleString()}–{req.budgetMax.toLocaleString()}
              /mo
            </p>
          </section>

          <section className="rounded-[22px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_16px_36px_-28px_rgba(2,40,24,0.55)] ring-1 ring-[var(--color-border)]">
            <p className="flex items-center gap-3 font-[family-name:var(--font-display)] text-[15px] font-bold text-[var(--cc-color-1)]">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)] text-[var(--cc-color-3)]">
                <FileText className="size-[18px]" />
              </span>
              What you&apos;ll need
            </p>
            <div className="mt-3 flex flex-col gap-3">
              {HIRE_DRIVER_REQUIREMENTS.map((block) => (
                <div key={block.id}>
                  <p className="text-[13px] font-bold text-[var(--cc-color-1)]">
                    {block.title}
                  </p>
                  <ul className="mt-1.5 space-y-1 text-[12.5px] text-[var(--color-fg-secondary)]">
                    {block.items.map((item) => (
                      <li key={item} className="flex gap-1.5">
                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[var(--cc-color-3)]" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <button
            type="button"
            className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--cc-color-3)] text-[15px] font-semibold text-white shadow-[0_14px_30px_-16px_rgba(0,158,70,0.9)] transition-colors hover:bg-[var(--cc-color-1)]"
            onClick={publish}
          >
            <BadgeCheck className="size-5 transition-transform group-hover:scale-110" />
            Publish driver request
          </button>
        </>
      ) : null}

      {step < 4 ? (
        <div className="flex gap-2">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-[var(--color-bg-elevated)] px-5 text-[14px] font-semibold text-[var(--cc-color-1)] ring-1 ring-[var(--color-border-strong)] transition-colors hover:bg-[var(--color-bg-muted)]"
            >
              Back
            </button>
          ) : null}
          <button
            type="button"
            className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--cc-color-3)] text-[15px] font-semibold text-white shadow-[0_14px_30px_-16px_rgba(0,158,70,0.9)] transition-colors hover:bg-[var(--cc-color-1)]"
            onClick={() => setStep((s) => Math.min(4, s + 1))}
          >
            Continue
            <ChevronRight className="size-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      ) : null}

      {/* Matched drivers */}
      {req.enabled && matches.length ? (
        <section>
          <p className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-[var(--color-fg-muted)] uppercase">
            <UserRound className="size-3.5 text-[var(--cc-color-3)]" />
            Matched drivers ({matches.length})
          </p>
          <div className="flex flex-col gap-2.5">
            {matches.map((d) => (
              <article
                key={d.id}
                className="rounded-[22px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_16px_36px_-28px_rgba(2,40,24,0.55)] ring-1 ring-[var(--color-border)] transition-transform hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--cc-color-1)]">
                      {d.name}
                      {d.verified ? (
                        <BadgeCheck className="size-4 text-[var(--cc-color-3)]" />
                      ) : null}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[12px] text-[var(--color-fg-muted)]">
                      <Star className="size-3 fill-amber-400 text-amber-400" />
                      {d.rating} · {d.tripsCompleted} trips ·{" "}
                      {d.experienceYears} yrs
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)] px-2.5 py-1 text-[10px] font-bold text-[var(--cc-color-1)] uppercase">
                    {categoryLabel(d.category)}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="rounded-full bg-[var(--color-bg-muted)] px-2.5 py-1 font-medium text-[var(--color-fg-secondary)]">
                    PKR {d.expectedSalary.toLocaleString()}/mo
                  </span>
                  <span className="rounded-full bg-[var(--color-bg-muted)] px-2.5 py-1 font-medium text-[var(--color-fg-secondary)]">
                    {d.licenseClass} · {d.transmission}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-5 gap-1.5 rounded-[14px] bg-[var(--color-bg-muted)] px-2 py-2.5">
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
                        className="mx-auto h-1.5 max-w-[44px] rounded-full"
                        style={{
                          background: `linear-gradient(to right, var(--cc-color-3) ${val}%, color-mix(in srgb, var(--color-fg) 10%, transparent) ${val}%)`,
                        }}
                      />
                      <p className="mt-1 text-[9px] font-semibold tracking-wide text-[var(--color-fg-muted)] uppercase">
                        {label}
                      </p>
                    </div>
                  ))}
                </div>
                {contactId === d.id ? (
                  <p className="mt-3 rounded-[14px] bg-[color-mix(in_srgb,var(--cc-color-2)_18%,transparent)] px-3 py-2.5 text-[12.5px] font-medium text-[var(--cc-color-1)]">
                    Interest sent. The driver will see your request at launch.
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => setContactId(d.id)}
                    className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[var(--cc-color-1)] text-[13px] font-semibold text-white transition-colors hover:bg-[var(--cc-color-3)]"
                  >
                    Request this driver
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
      ) : req.enabled ? (
        <div className="rounded-[22px] border border-dashed border-[var(--color-border-strong)] px-5 py-6 text-center text-[13px] text-[var(--color-fg-muted)]">
          No drivers fit yet. Try a wider budget or different shift days.
        </div>
      ) : null}

      {saved ? (
        <p className="text-center text-[12.5px] font-medium text-[var(--cc-color-3)]">
          Request published. It&apos;s on the map now.
        </p>
      ) : null}

      <p className="text-center text-[11px] text-[var(--color-fg-muted)]">
        {displayName?.split(" ")[0] ?? "You"} · car owner hiring a verified
        driver
      </p>
    </div>
  );
}
