"use client";

import { useEffect, useState } from "react";

import {
  estimateFare,
  type FareEstimate,
} from "@/features/pricing/pricing-api";
import {
  estimateCaptainRouteChargePkr,
  formatPkr,
} from "@/lib/commute-pricing";

type CaptainRouteFareEstimateProps = {
  distanceMeters: number | null | undefined;
  perKmChargePkr: number | null | undefined;
  seatsAvailable?: number;
  durationLabel?: string | null;
  origin?: { lat: number; lng: number } | null;
  destination?: { lat: number; lng: number } | null;
};

const VEHICLES = [
  ["motorcycle", "Bike"],
  ["rickshaw", "Rickshaw"],
  ["standard_car", "Car"],
  ["premium_car", "Premium"],
  ["electric", "EV"],
] as const;

export function CaptainRouteFareEstimate({
  distanceMeters,
  perKmChargePkr,
  seatsAvailable = 1,
  durationLabel,
  origin = null,
  destination = null,
}: CaptainRouteFareEstimateProps) {
  const [vehicleCode, setVehicleCode] =
    useState<(typeof VEHICLES)[number][0]>("standard_car");
  const [engine, setEngine] = useState<FareEstimate | null>(null);
  const [engineError, setEngineError] = useState<string | null>(null);

  useEffect(() => {
    if (!origin || !destination) {
      setEngine(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void estimateFare({ vehicleCode, origin, destination })
        .then((result) => {
          if (!cancelled) {
            setEngine(result);
            setEngineError(null);
          }
        })
        .catch(() => {
          if (!cancelled)
            setEngineError("Fare engine is unavailable right now.");
        });
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [origin, destination, vehicleCode]);
  if (!distanceMeters || !perKmChargePkr) {
    return (
      <p className="rounded-[16px] border border-dashed border-[color-mix(in_srgb,var(--color-fg)_14%,transparent)] px-4 py-3 text-[13px] text-[var(--color-fg-muted)]">
        Set start and destination — we&apos;ll calculate approximate km and your
        charges from your per-km rate.
      </p>
    );
  }

  const estimate = estimateCaptainRouteChargePkr({
    distanceMeters,
    perKmChargePkr,
    seatsAvailable,
  });

  if (!estimate) return null;

  return (
    <div className="rounded-[18px] bg-[color-mix(in_srgb,var(--color-brand)_10%,transparent)] p-4">
      <p className="text-[12px] font-semibold tracking-[0.1em] text-[var(--color-brand)] uppercase">
        Your route estimate
      </p>
      <div className="mt-2 flex items-end justify-between gap-3">
        <div>
          <p className="font-[family-name:var(--font-display)] text-[1.35rem] font-extrabold text-[var(--cc-color-1)]">
            {formatPkr(estimate.perSeatPkr)}
            <span className="ml-1 text-[14px] font-normal text-[var(--color-fg-muted)]">
              / seat
            </span>
          </p>
          <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
            ~{estimate.distanceKm} km
            {durationLabel ? ` · ${durationLabel}` : ""} ·{" "}
            {formatPkr(perKmChargePkr)}
            /km
          </p>
        </div>
        {seatsAvailable > 1 ? (
          <div className="text-right">
            <p className="text-[13px] font-semibold text-[var(--color-fg)]">
              {formatPkr(estimate.fullTripPkr)}
            </p>
            <p className="text-[11px] text-[var(--color-fg-muted)]">
              if {seatsAvailable} seats fill
            </p>
          </div>
        ) : null}
      </div>
      <EngineOptions
        vehicleCode={vehicleCode}
        onVehicle={setVehicleCode}
        engine={engine}
        error={engineError}
      />
    </div>
  );
}

function EngineOptions({
  vehicleCode,
  onVehicle,
  engine,
  error,
}: {
  vehicleCode: string;
  onVehicle: (code: (typeof VEHICLES)[number][0]) => void;
  engine: FareEstimate | null;
  error: string | null;
}) {
  const options = engine?.driver?.options ?? engine?.passenger.options ?? [];
  return (
    <div className="mt-3 border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] pt-3">
      <p className="text-[12px] font-semibold text-[var(--color-fg)]">
        Suggested fares
      </p>
      <div className="mt-2 flex flex-wrap gap-1">
        {VEHICLES.map(([code, label]) => (
          <button
            key={code}
            type="button"
            onClick={() => onVehicle(code)}
            className={[
              "rounded-full px-2.5 py-1 text-[11px] font-semibold",
              vehicleCode === code
                ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                : "bg-white/70 text-[var(--color-fg-muted)]",
            ].join(" ")}
          >
            {label}
          </button>
        ))}
      </div>
      {error ? (
        <p className="mt-2 text-[12px] text-[var(--color-danger)]">{error}</p>
      ) : null}
      {engine ? (
        <p className="mt-2 text-[11px] text-[var(--color-fg-muted)]">
          {engine.fuel.stale ? "Stale" : "Verified"} {engine.fuel.fuelKind}{" "}
          {formatPkr(Math.round(engine.fuel.pricePkr))}/{engine.fuel.unit} ·{" "}
          {engine.fuel.source} ·{" "}
          {engine.distanceQuality === "road"
            ? "road distance"
            : "approximate distance"}
          {" · traffic not available"}
          {engine.passenger.pickupAdjustmentPkr
            ? ""
            : " · pickup not included until a driver location is set"}
        </p>
      ) : null}
      <div className="mt-2 flex flex-col gap-1.5">
        {options.map((option) => (
          <div
            key={option.code}
            className="flex items-center justify-between text-[13px]"
          >
            <span>{option.label}</span>
            <span className="font-semibold">
              {formatPkr(option.farePkr)}
              {option.driverNetPkr != null ? (
                <span className="ml-2 font-normal text-[var(--color-fg-muted)]">
                  net {formatPkr(option.driverNetPkr)}
                </span>
              ) : null}
            </span>
          </div>
        ))}
      </div>
      {engine?.warnings.slice(0, 2).map((warning) => (
        <p
          key={warning}
          className="mt-1 text-[11px] text-[var(--color-fg-muted)]"
        >
          {warning}
        </p>
      ))}
    </div>
  );
}
