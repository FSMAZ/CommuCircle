"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminGate } from "@/features/admin/admin-gate";
import { AdminShell } from "@/features/admin/admin-shell";
import { formatPkr } from "@/lib/commute-pricing";
import { apiRequest, ApiError } from "@/services/api/client";

type FuelRow = {
  fuelKind: string;
  pricePkr: number;
  unit: string;
  source: string;
  effectiveAt: string;
  stale: boolean;
  live: boolean;
};

type VehicleRow = {
  code: string;
  label: string;
  fuelKind: string;
  kmPerUnit: number;
  seats: number;
};

type SimResult = {
  fuel: FuelRow;
  distanceQuality: string;
  passenger: {
    tripKm: number;
    tripMinutes: number;
    pickupKm: number;
    options: Array<{
      code: string;
      label: string;
      farePkr: number;
      driverNetPkr?: number;
      platformFeePkr?: number;
    }>;
  };
  driver: {
    operatingCostPkr: number;
    options: Array<{
      code: string;
      label: string;
      farePkr: number;
      driverNetPkr?: number;
      platformFeePkr?: number;
      earningsPerHourPkr?: number | null;
    }>;
  } | null;
  warnings: string[];
};

type Metrics = {
  calculations: number;
  averageTripKm: number | null;
  averagePickupKm: number | null;
  offers: Record<string, number>;
  riderAcceptanceRate: number | null;
  averageAcceptedFarePkr: number | null;
  averageDriverNetPkr: number | null;
  note: string;
};

export function AdminPricingPage() {
  return (
    <AdminGate>
      <AdminShell
        active="pricing"
        title="Pricing control"
        description="Verified fuel prices, vehicle profiles, fare simulator, and offer metrics. Demand and live traffic stay off until real signals exist."
      >
        <PricingBody />
      </AdminShell>
    </AdminGate>
  );
}

function PricingBody() {
  const [fuel, setFuel] = useState<FuelRow[]>([]);
  const [vehicles, setVehicles] = useState<VehicleRow[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [kind, setKind] = useState("petrol");
  const [price, setPrice] = useState("268.68");
  const [unit, setUnit] = useState("litre");
  const [source, setSource] = useState("admin-verified");
  const [vehicleCode, setVehicleCode] = useState("standard_car");
  const [pickupKm, setPickupKm] = useState("3");
  const [tripKm, setTripKm] = useState("12");
  const [simFuel, setSimFuel] = useState("");
  const [sim, setSim] = useState<SimResult | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      const [f, v, m] = await Promise.all([
        apiRequest<{ items: FuelRow[] }>("/v1/admin/pricing/fuel-prices"),
        apiRequest<{ items: VehicleRow[] }>("/v1/admin/pricing/vehicle-profiles"),
        apiRequest<Metrics>("/v1/admin/pricing/metrics"),
      ]);
      setFuel(f.items);
      setVehicles(v.items);
      setMetrics(m);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t load pricing.");
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function saveFuel() {
    setBusy(true);
    try {
      await apiRequest("/v1/admin/pricing/fuel-prices", {
        method: "POST",
        body: {
          fuelKind: kind,
          pricePkr: Number(price),
          unit,
          source,
          region: "Pakistan",
        },
      });
      await reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fuel update failed.");
    } finally {
      setBusy(false);
    }
  }

  async function runSim() {
    setBusy(true);
    try {
      // Fixed Karachi corridor sample: Malir → Korangi, plus a synthetic pickup offset.
      const origin = { lat: 24.91266, lng: 67.19175 };
      const destination = { lat: 24.835, lng: 67.14 };
      const pickupKmN = Math.max(0, Number(pickupKm) || 0);
      const driverLocation =
        pickupKmN > 0
          ? {
              lat: origin.lat + pickupKmN / 110.54,
              lng: origin.lng,
            }
          : undefined;
      const body: Record<string, unknown> = {
        vehicleCode,
        origin,
        destination,
        driverLocation,
      };
      if (simFuel.trim()) body.fuelPricePkr = Number(simFuel);
      // tripKm field is informational for the admin; OSRM still resolves the road path.
      void tripKm;
      const result = await apiRequest<SimResult>("/v1/admin/pricing/simulate", {
        method: "POST",
        body,
      });
      setSim(result);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Simulate failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      {error ? (
        <p className="rounded-[12px] bg-[color-mix(in_srgb,var(--color-danger)_10%,transparent)] px-3 py-2 text-[13px] text-[var(--color-danger)]">
          {error}
        </p>
      ) : null}

      <section className="rounded-[16px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] p-4">
        <h2 className="text-[16px] font-semibold">Verified fuel prices</h2>
        <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
          Not a live pump feed. Stale after the policy window; always show source
          and effective date.
        </p>
        <ul className="mt-3 flex flex-col gap-2">
          {fuel.map((row) => (
            <li
              key={row.fuelKind}
              className="flex items-center justify-between gap-3 text-[13px]"
            >
              <span className="capitalize">
                {row.fuelKind} · {formatPkr(Math.round(row.pricePkr * 100) / 100)}/
                {row.unit}
              </span>
              <span className="text-[var(--color-fg-muted)]">
                {row.stale ? "Stale" : "Verified"} · {row.source} ·{" "}
                {new Date(row.effectiveAt).toLocaleDateString()}
                {row.live ? "" : " · not live"}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 grid gap-2 sm:grid-cols-4">
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            className="rounded-[10px] border border-[color-mix(in_srgb,var(--color-fg)_12%,transparent)] bg-white px-3 py-2 text-[13px]"
          >
            {["petrol", "diesel", "cng", "electric"].map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
          <Input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="PKR" />
          <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="unit" />
          <Input
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="source"
          />
        </div>
        <Button type="button" className="mt-3" disabled={busy} onClick={() => void saveFuel()}>
          Publish fuel price
        </Button>
      </section>

      <section className="rounded-[16px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] p-4">
        <h2 className="text-[16px] font-semibold">Vehicle profiles</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {vehicles.map((v) => (
            <li
              key={v.code}
              className="rounded-[12px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-3 py-2 text-[13px]"
            >
              <p className="font-semibold">{v.label}</p>
              <p className="text-[var(--color-fg-muted)]">
                {v.code} · {v.fuelKind} · {v.kmPerUnit} km/unit · {v.seats} seats
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-[16px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] p-4">
        <h2 className="text-[16px] font-semibold">Simulator</h2>
        <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
          Sample Malir → Korangi road route. Pickup km shifts a synthetic driver
          location north of origin. Traffic is never invented.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-4">
          <select
            value={vehicleCode}
            onChange={(e) => setVehicleCode(e.target.value)}
            className="rounded-[10px] border border-[color-mix(in_srgb,var(--color-fg)_12%,transparent)] bg-white px-3 py-2 text-[13px]"
          >
            {vehicles.map((v) => (
              <option key={v.code} value={v.code}>
                {v.label}
              </option>
            ))}
          </select>
          <Input
            value={pickupKm}
            onChange={(e) => setPickupKm(e.target.value)}
            placeholder="Pickup km"
          />
          <Input
            value={tripKm}
            onChange={(e) => setTripKm(e.target.value)}
            placeholder="Trip km (info)"
          />
          <Input
            value={simFuel}
            onChange={(e) => setSimFuel(e.target.value)}
            placeholder="Fuel override PKR"
          />
        </div>
        <Button type="button" className="mt-3" disabled={busy} onClick={() => void runSim()}>
          Run simulation
        </Button>
        {sim ? (
          <div className="mt-4 flex flex-col gap-2 text-[13px]">
            <p className="text-[var(--color-fg-muted)]">
              {sim.distanceQuality} distance · operating{" "}
              {formatPkr(Math.round(sim.driver?.operatingCostPkr ?? 0))} · fuel{" "}
              {formatPkr(Math.round(sim.fuel.pricePkr))}
              {sim.fuel.stale ? " (stale)" : ""}
            </p>
            {(sim.driver?.options ?? sim.passenger.options).map((o) => (
              <div key={o.code} className="flex justify-between gap-3">
                <span>{o.label}</span>
                <span className="font-semibold">
                  {formatPkr(o.farePkr)}
                  {o.driverNetPkr != null ? (
                    <span className="ml-2 font-normal text-[var(--color-fg-muted)]">
                      net {formatPkr(o.driverNetPkr)}
                    </span>
                  ) : null}
                </span>
              </div>
            ))}
            {sim.warnings.map((w) => (
              <p key={w} className="text-[12px] text-[var(--color-fg-muted)]">
                {w}
              </p>
            ))}
          </div>
        ) : null}
      </section>

      {metrics ? (
        <section className="rounded-[16px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] p-4">
          <h2 className="text-[16px] font-semibold">Metrics</h2>
          <p className="mt-2 text-[13px] text-[var(--color-fg-muted)]">
            Calculations {metrics.calculations} · avg trip{" "}
            {metrics.averageTripKm?.toFixed(1) ?? "—"} km · avg pickup{" "}
            {metrics.averagePickupKm?.toFixed(1) ?? "—"} km · acceptance{" "}
            {metrics.riderAcceptanceRate != null
              ? `${Math.round(metrics.riderAcceptanceRate * 100)}%`
              : "—"}
          </p>
          <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">{metrics.note}</p>
        </section>
      ) : null}
    </div>
  );
}
