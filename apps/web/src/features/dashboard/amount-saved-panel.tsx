"use client";

import { Button } from "@commucircle/ui";
import type { ReactNode } from "react";
import {
  Calculator,
  Car,
  ChevronDown,
  Fuel,
  PiggyBank,
  TrendingUp,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  DEFAULT_SAVINGS_INPUT,
  SAVINGS_STORAGE_KEY,
  computeSavingsBreakdown,
  formatPkr,
  savedForPeriod,
  type SavingsCalculatorInput,
  type SavingsPeriod,
  type SavingsRole,
} from "@/features/dashboard/savings-calculator";
import { FUEL_PRICES_PKR, type FuelType } from "@/lib/commute-pricing";

type AmountSavedPanelProps = {
  /** Pre-fill one-way km from saved route when available. */
  defaultDistanceKm?: number;
  isCaptain?: boolean;
};

const PERIODS: Array<{ id: SavingsPeriod; label: string }> = [
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
  { id: "quarter", label: "Quarter" },
];

const FUEL_OPTIONS: FuelType[] = [
  "petrol",
  "diesel",
  "cng",
  "hybrid",
  "electric",
];

function loadSavedInput(): SavingsCalculatorInput {
  if (typeof window === "undefined") return DEFAULT_SAVINGS_INPUT;
  try {
    const raw = window.localStorage.getItem(SAVINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SAVINGS_INPUT;
    return { ...DEFAULT_SAVINGS_INPUT, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SAVINGS_INPUT;
  }
}

export function AmountSavedPanel({
  defaultDistanceKm,
  isCaptain = false,
}: AmountSavedPanelProps) {
  const [role, setRole] = useState<SavingsRole>(isCaptain ? "driver" : "rider");
  const [period, setPeriod] = useState<SavingsPeriod>("month");
  const [calcOpen, setCalcOpen] = useState(true);
  const [input, setInput] = useState<SavingsCalculatorInput>(() => ({
    ...loadSavedInput(),
    role: isCaptain ? "driver" : "rider",
    distanceKmOneWay: defaultDistanceKm ?? loadSavedInput().distanceKmOneWay,
  }));

  useEffect(() => {
    if (defaultDistanceKm && defaultDistanceKm > 0) {
      setInput((prev) => ({ ...prev, distanceKmOneWay: defaultDistanceKm }));
    }
  }, [defaultDistanceKm]);

  useEffect(() => {
    setInput((prev) => ({ ...prev, role }));
  }, [role]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVINGS_STORAGE_KEY, JSON.stringify(input));
    } catch {
      /* ignore */
    }
  }, [input]);

  const breakdown = useMemo(() => computeSavingsBreakdown(input), [input]);
  const totalSaved = savedForPeriod(breakdown, period);

  function patch(partial: Partial<SavingsCalculatorInput>) {
    setInput((prev) => ({ ...prev, ...partial }));
  }

  return (
    <div className="flex w-full flex-col gap-5 pb-6">
      <header className="text-center">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--color-brand)] uppercase">
          Amount saved
        </p>
        <h2 className="mt-1 font-[family-name:var(--font-display)] text-[1.45rem] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
          Your commute savings
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
          Track what you keep as a Circler or earn back as a Captain — fuel,
          ride-hail, and shared-seat math in one place.
        </p>
      </header>

      {/* Role toggle — wireframe: Being Rider / Being Driver */}
      <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-1 rounded-[14px] bg-[var(--color-bg-elevated)] p-1 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
        {(
          [
            ["rider", "Being Circler", Users],
            ["driver", "Being Captain", Car],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setRole(id)}
            className={[
              "flex items-center justify-center gap-2 rounded-[11px] py-2.5 text-[12px] font-semibold transition",
              role === id
                ? "bg-[var(--color-brand)] text-[var(--color-on-brand)] shadow-sm"
                : "text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]",
            ].join(" ")}
          >
            <Icon className="size-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Period + hero total */}
      <section className="mx-auto w-full max-w-md overflow-hidden rounded-[22px] bg-gradient-to-br from-[#0f5c4c] to-[#0a3d32] px-5 py-5 text-white shadow-[0_16px_40px_rgba(15,92,76,0.28)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.14em] text-white/70 uppercase">
              Total saved · {PERIODS.find((p) => p.id === period)?.label}
            </p>
            <p className="mt-2 font-[family-name:var(--font-display)] text-[2.1rem] font-bold tracking-[-0.04em]">
              {formatPkr(totalSaved)}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[12px] text-white/75">
              <TrendingUp className="size-3.5" />
              {formatPkr(breakdown.savedPerTrip)} per trip ·{" "}
              {breakdown.tripsPerWeek} trips / week
            </p>
          </div>
          <span className="flex size-11 items-center justify-center rounded-full bg-white/12">
            <PiggyBank className="size-5" />
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={[
                "rounded-full px-3 py-1 text-[11px] font-bold transition",
                period === p.id
                  ? "bg-white text-[#0f5c4c]"
                  : "bg-white/12 text-white/90 hover:bg-white/20",
              ].join(" ")}
            >
              {p.label}
            </button>
          ))}
        </div>
      </section>

      {/* Quick breakdown */}
      <section className="mx-auto grid w-full max-w-md grid-cols-2 gap-2">
        <StatCard
          label={role === "rider" ? "Seat fare / trip" : "Passenger income"}
          value={formatPkr(
            role === "rider"
              ? breakdown.commuteCostPerTrip
              : breakdown.fareIncomePerTrip,
          )}
        />
        <StatCard
          label={role === "rider" ? "Without sharing" : "Fuel / trip"}
          value={formatPkr(
            role === "rider"
              ? breakdown.alternativeCostPerTrip
              : breakdown.fuelCostPerTrip,
          )}
        />
        <StatCard
          label="Yearly projection"
          value={formatPkr(breakdown.savedYearly)}
          accent
        />
        <StatCard
          label="Per km (seat)"
          value={`Rs ${breakdown.perKmSeat.toFixed(1)}`}
        />
      </section>

      {/* Advanced calculator */}
      <section className="mx-auto w-full max-w-md rounded-[20px] border border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[color-mix(in_srgb,var(--color-bg)_98%,transparent)]">
        <button
          type="button"
          onClick={() => setCalcOpen((o) => !o)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left"
        >
          <span className="flex items-center gap-2 text-[14px] font-semibold">
            <Calculator className="size-4 text-[var(--color-brand)]" />
            Savings calculator
          </span>
          <ChevronDown
            className={[
              "size-4 text-[var(--color-fg-muted)] transition",
              calcOpen ? "rotate-180" : "",
            ].join(" ")}
          />
        </button>

        {calcOpen ? (
          <div className="space-y-4 border-t border-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-4 py-4">
            <Field label="One-way distance (km)">
              <input
                type="range"
                min={3}
                max={45}
                step={0.5}
                aria-label="One-way distance (km)"
                value={input.distanceKmOneWay}
                onChange={(e) =>
                  patch({ distanceKmOneWay: Number(e.target.value) })
                }
                className="w-full accent-[var(--color-brand)]"
              />
              <p className="mt-1 text-[13px] font-semibold tabular-nums">
                {input.distanceKmOneWay.toFixed(1)} km ·{" "}
                {(input.distanceKmOneWay * 2).toFixed(1)} km round trip
              </p>
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Days / week">
                <input
                  type="number"
                  min={1}
                  max={7}
                  aria-label="Days per week"
                  value={input.daysPerWeek}
                  onChange={(e) =>
                    patch({ daysPerWeek: Number(e.target.value) || 5 })
                  }
                  className="w-full rounded-[10px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[var(--color-bg)] px-3 py-2 text-[13px] font-semibold tabular-nums outline-none focus:ring-2 focus:ring-[color-mix(in_srgb,var(--color-brand)_35%,transparent)]"
                />
              </Field>
              <Field label="Trips / day">
                <input
                  type="number"
                  min={1}
                  max={4}
                  aria-label="Trips per day"
                  value={input.tripsPerDay}
                  onChange={(e) =>
                    patch({ tripsPerDay: Number(e.target.value) || 2 })
                  }
                  className="w-full rounded-[10px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[var(--color-bg)] px-3 py-2 text-[13px] font-semibold tabular-nums outline-none focus:ring-2 focus:ring-[color-mix(in_srgb,var(--color-brand)_35%,transparent)]"
                />
              </Field>
            </div>

            <Field label="Fuel type">
              <div className="flex flex-wrap gap-1.5">
                {FUEL_OPTIONS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() =>
                      patch({
                        fuelType: f,
                        kmPerLiter:
                          f === input.fuelType
                            ? input.kmPerLiter
                            : f === "petrol"
                              ? 11
                              : f === "diesel"
                                ? 13
                                : f === "cng"
                                  ? 16
                                  : f === "hybrid"
                                    ? 20
                                    : 8,
                      })
                    }
                    className={[
                      "rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize",
                      input.fuelType === f
                        ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                        : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg-muted)]",
                    ].join(" ")}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Vehicle average (km / litre)">
              <input
                type="number"
                min={5}
                max={30}
                step={0.5}
                aria-label="Vehicle average (km per litre)"
                value={input.kmPerLiter}
                onChange={(e) =>
                  patch({ kmPerLiter: Number(e.target.value) || 11 })
                }
                className="calc-input"
              />
              <p className="mt-1 text-[11px] text-[var(--color-fg-muted)]">
                Petrol ref: Rs {FUEL_PRICES_PKR[input.fuelType]} /{" "}
                {input.fuelType === "electric" ? "unit" : "L"}
              </p>
            </Field>

            {role === "rider" ? (
              <Field label="Compare savings against">
                <div className="grid grid-cols-2 gap-1 rounded-[12px] bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] p-1">
                  {(
                    [
                      ["ride_hail", "Ride-hail"],
                      ["own_car", "Own car fuel"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => patch({ compareMode: id })}
                      className={[
                        "rounded-[10px] py-2 text-[11px] font-semibold",
                        input.compareMode === id
                          ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                          : "text-[var(--color-fg-muted)]",
                      ].join(" ")}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {input.compareMode === "ride_hail" ? (
                  <input
                    type="number"
                    min={25}
                    max={80}
                    aria-label="Ride-hailing fare (PKR per km)"
                    value={input.rideHailPkrPerKm}
                    onChange={(e) =>
                      patch({
                        rideHailPkrPerKm: Number(e.target.value) || 45,
                      })
                    }
                    className="mt-2 w-full rounded-[10px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[var(--color-bg)] px-3 py-2 text-[13px] font-semibold tabular-nums outline-none focus:ring-2 focus:ring-[color-mix(in_srgb,var(--color-brand)_35%,transparent)]"
                    placeholder="PKR per km"
                  />
                ) : null}
              </Field>
            ) : (
              <Field label="Average seats filled per run">
                <input
                  type="range"
                  min={1}
                  max={4}
                  aria-label="Average seats filled per run"
                  value={input.seatsFilled}
                  onChange={(e) =>
                    patch({ seatsFilled: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--color-brand)]"
                />
                <p className="mt-1 text-[13px] font-semibold">
                  {input.seatsFilled} seat{input.seatsFilled > 1 ? "s" : ""}
                </p>
              </Field>
            )}

            <div className="rounded-[14px] bg-[color-mix(in_srgb,var(--color-brand)_8%,transparent)] px-3.5 py-3">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-[var(--color-brand)] uppercase">
                <Fuel className="size-3.5" />
                Calculation breakdown
              </p>
              <ul className="mt-2 space-y-1.5 text-[12px] text-[var(--color-fg-secondary)]">
                {role === "rider" ? (
                  <>
                    <li>
                      Without sharing:{" "}
                      <strong>
                        {formatPkr(breakdown.alternativeCostPerTrip)}
                      </strong>{" "}
                      / trip
                    </li>
                    <li>
                      CommuCircle seat:{" "}
                      <strong>{formatPkr(breakdown.commuteCostPerTrip)}</strong>{" "}
                      / trip
                    </li>
                    <li>
                      You keep:{" "}
                      <strong className="text-[var(--color-brand)]">
                        {formatPkr(breakdown.savedPerTrip)}
                      </strong>{" "}
                      / trip
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      Fuel cost:{" "}
                      <strong>{formatPkr(breakdown.fuelCostPerTrip)}</strong> /
                      trip
                    </li>
                    <li>
                      From {input.seatsFilled} seats:{" "}
                      <strong>{formatPkr(breakdown.fareIncomePerTrip)}</strong>
                    </li>
                    <li>
                      Net after fuel:{" "}
                      <strong className="text-[var(--color-brand)]">
                        {formatPkr(breakdown.netPerTrip)}
                      </strong>{" "}
                      / trip
                    </li>
                  </>
                )}
              </ul>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => setInput(DEFAULT_SAVINGS_INPUT)}
            >
              Reset calculator
            </Button>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div
      className={[
        "rounded-[16px] px-3.5 py-3",
        accent
          ? "bg-[color-mix(in_srgb,var(--color-brand)_10%,transparent)]"
          : "bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)]",
      ].join(" ")}
    >
      <p className="text-[10px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
        {label}
      </p>
      <p
        className={[
          "mt-1 text-[15px] font-bold tracking-[-0.02em] tabular-nums",
          accent ? "text-[var(--color-brand)]" : "",
        ].join(" ")}
      >
        {value}
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
        {label}
      </p>
      {children}
    </div>
  );
}
