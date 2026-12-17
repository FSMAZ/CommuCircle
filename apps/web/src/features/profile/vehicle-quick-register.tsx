"use client";

import { Button } from "@commucircle/ui";
import { useState } from "react";

import { ROLE } from "@/constants/roles";
import { routes } from "@/constants/routes";
import { saveDetailsSetup } from "@/features/details-setup/details-setup-api";
import { saveOnboardingDraft } from "@/features/onboarding/api";
import type { DriverVehicle } from "@/features/onboarding/types";
import { ApiError } from "@/services/api/client";

const fieldClass =
  "h-12 w-full rounded-[14px] bg-[var(--color-bg-elevated)] ring-1 ring-[var(--color-border)] px-3.5 text-[15px] text-[var(--color-fg)] outline-none focus:ring-2 focus:ring-[var(--cc-color-3)]";

const labelClass =
  "mb-1.5 block text-[12px] font-semibold text-[var(--color-fg-muted)]";

type VehicleQuickRegisterProps = {
  onDone: () => void;
};

/**
 * 3-step car register → unlocks Captain mode (hasVehicle).
 */
export function VehicleQuickRegister({ onDone }: VehicleQuickRegisterProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [brand, setBrand] = useState("Toyota");
  const [model, setModel] = useState("Corolla");
  const [color, setColor] = useState("");
  const [seats, setSeats] = useState(3);
  const [plate, setPlate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function finish() {
    setBusy(true);
    setError(null);
    try {
      const vehicle: DriverVehicle = {
        id: crypto.randomUUID(),
        vehicleType: "sedan",
        brand: brand.trim(),
        model: model.trim(),
        color: color.trim(),
        registrationNumber: plate.trim().toUpperCase(),
        seatsAvailable: seats,
        photos: [],
      };
      await saveOnboardingDraft({
        hasVehicle: true,
        driverData: {
          brand: vehicle.brand,
          model: vehicle.model,
          color: vehicle.color,
          registrationNumber: vehicle.registrationNumber,
          seatsAvailable: vehicle.seatsAvailable,
          vehicleType: vehicle.vehicleType,
          vehicles: [vehicle],
        },
      });
      await saveDetailsSetup({
        vehicles: [vehicle],
      });
      onDone();
      window.location.href = routes.driverDashboard;
    } catch (err) {
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Couldn’t register car.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-col gap-4 rounded-[24px] bg-[color-mix(in_srgb,var(--color-bg)_78%,transparent)] p-5 shadow-[var(--elev-1)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_7%,transparent)]">
      <div>
        <p className="text-[12px] font-semibold tracking-[0.08em] text-[var(--color-brand)] uppercase">
          Become a {ROLE.captain.label}
        </p>
        <h2 className="mt-1 font-[family-name:var(--font-display)] text-[1.25rem] font-extrabold text-[var(--cc-color-1)]">
          Register your car · step {step} of 3
        </h2>
        <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
          No car? Stay a {ROLE.circler.label}. Have a car? Finish these 3 steps.
        </p>
      </div>

      {step === 1 ? (
        <div className="flex flex-col gap-3">
          <div>
            <label className={labelClass} htmlFor="vq-brand">
              Brand
            </label>
            <input
              id="vq-brand"
              className={fieldClass}
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Toyota"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="vq-model">
              Model
            </label>
            <input
              id="vq-model"
              className={fieldClass}
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Corolla"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="vq-color">
              Color
            </label>
            <input
              id="vq-color"
              className={fieldClass}
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="White"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="vq-seats">
              Empty seats to share
            </label>
            <input
              id="vq-seats"
              type="number"
              min={1}
              max={6}
              className={fieldClass}
              value={seats}
              onChange={(e) => setSeats(Number(e.target.value) || 1)}
            />
          </div>
          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={!brand.trim() || !model.trim() || !color.trim()}
            onClick={() => setStep(2)}
          >
            Next · plate
          </Button>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="flex flex-col gap-3">
          <div>
            <label className={labelClass} htmlFor="vq-plate">
              Registration number
            </label>
            <input
              id="vq-plate"
              className={fieldClass}
              value={plate}
              onChange={(e) => setPlate(e.target.value)}
              placeholder="ABC-123"
              autoCapitalize="characters"
            />
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="flex-1"
              onClick={() => setStep(1)}
            >
              Back
            </Button>
            <Button
              type="button"
              size="lg"
              className="flex-1"
              disabled={plate.trim().length < 3}
              onClick={() => setStep(3)}
            >
              Next · confirm
            </Button>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="flex flex-col gap-3">
          <div className="rounded-[16px] bg-[var(--color-bg-elevated)] px-4 py-3 text-[14px] text-[var(--color-fg)] shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
            <p className="font-semibold">
              {[color, brand, model].filter(Boolean).join(" ")}
            </p>
            <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
              {plate.toUpperCase()} · {seats} seat{seats === 1 ? "" : "s"}
            </p>
          </div>
          <p className="text-[13px] text-[var(--color-fg-muted)]">
            You’ll become a {ROLE.captain.label} and can publish routes. Photos
            &amp; verification can be finished later in setup.
          </p>
          {error ? (
            <p className="text-[13px] text-[var(--color-danger)]" role="alert">
              {error}
            </p>
          ) : null}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="flex-1"
              onClick={() => setStep(2)}
              disabled={busy}
            >
              Back
            </Button>
            <Button
              type="button"
              size="lg"
              className="flex-1"
              disabled={busy}
              onClick={() => void finish()}
            >
              {busy ? "Saving…" : `Start as ${ROLE.captain.label}`}
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
