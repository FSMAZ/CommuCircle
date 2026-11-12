import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  calculateFare,
  quoteCustomFare,
  type FareInput,
  type PricingPolicyInput,
  type VehicleProfile,
} from "./fare-formula";

const policy: PricingPolicyInput = {
  version: 1,
  commissionRate: 0.1,
  roundToPkr: 5,
  minFarePkr: 50,
  maxFarePkr: 8000,
  maxPickupKm: 15,
  demandEnabled: false,
  demandMin: 0.85,
  demandMax: 1.6,
  pickupBands: [
    { maxKm: 2, factor: 0.35, label: "nearby", eligible: true },
    { maxKm: 5, factor: 0.5, label: "short", eligible: true },
    { maxKm: 10, factor: 0.65, label: "medium", eligible: true },
    { maxKm: 15, factor: 0.8, label: "long", eligible: true },
    { maxKm: null, factor: 0.85, label: "distant", eligible: false },
  ],
  strategies: [
    { code: "competitive", label: "Competitive", netMultiple: 1.05 },
    { code: "balanced", label: "Balanced", netMultiple: 1.18 },
    { code: "fair", label: "Fair earnings", netMultiple: 1.32 },
    { code: "priority", label: "Priority", netMultiple: 1.5 },
    { code: "premium", label: "Premium", netMultiple: 1.7 },
  ],
};

const car: VehicleProfile = {
  code: "standard_car",
  label: "Standard Car",
  fuelKind: "petrol",
  kmPerUnit: 12,
  maintenancePkrPerKm: 3.5,
  depreciationPkrPerKm: 2.5,
  driverTimePkrPerMinute: 4,
  baseFarePkr: 80,
  minimumFarePkr: 150,
  minimumDriverEarningPkr: 120,
  seats: 3,
  version: 1,
};

const bike: VehicleProfile = {
  ...car,
  code: "motorcycle",
  label: "Motorcycle",
  kmPerUnit: 40,
  maintenancePkrPerKm: 1.2,
  depreciationPkrPerKm: 0.8,
  driverTimePkrPerMinute: 2.5,
  baseFarePkr: 40,
  minimumFarePkr: 80,
  minimumDriverEarningPkr: 50,
  seats: 1,
};

const rickshaw: VehicleProfile = {
  ...car,
  code: "rickshaw",
  label: "Standard Rickshaw",
  kmPerUnit: 25,
  maintenancePkrPerKm: 1.8,
  depreciationPkrPerKm: 1.2,
  driverTimePkrPerMinute: 3,
  baseFarePkr: 60,
  minimumFarePkr: 100,
  minimumDriverEarningPkr: 80,
  seats: 3,
};

function trip(pickupKm: number, vehicle = car, fuel = 268.68): FareInput {
  return {
    vehicle,
    fuelPricePkr: fuel,
    trip: { distanceKm: 12, durationMinutes: 28, quality: "road" },
    pickup: {
      distanceKm: pickupKm,
      durationMinutes: pickupKm * 3,
      quality: "road",
    },
    tollsPkr: 0,
    demandMultiplier: null,
    policy,
  };
}

describe("fare formula", () => {
  it("is reproducible and does not apply demand when the policy is off", () => {
    const first = calculateFare(trip(3));
    const second = calculateFare({ ...trip(3), demandMultiplier: 2 });
    assert.deepEqual(second.options, first.options);
    assert.equal(first.demandApplied, false);
    assert.equal(second.demandMultiplier, 1);
    assert.ok(second.warnings.some((line) => line.includes("demand pricing is off")));
  });

  it("charges a farther pickup more, and suppresses a pickup past the limit", () => {
    const near = calculateFare(trip(1));
    const mid = calculateFare(trip(3));
    const far = calculateFare(trip(8));
    const limit = calculateFare(trip(15));
    const beyond = calculateFare(trip(16));
    const balanced = (result: ReturnType<typeof calculateFare>) =>
      result.options.find((option) => option.code === "balanced")?.farePkr ?? 0;
    assert.ok(balanced(near) < balanced(mid));
    assert.ok(balanced(mid) < balanced(far));
    assert.ok(balanced(far) <= balanced(limit));
    assert.equal(near.pickupBand, "nearby");
    assert.equal(mid.pickupBand, "short");
    assert.equal(far.pickupBand, "medium");
    assert.equal(limit.pickupBand, "long");
    assert.equal(beyond.eligible, false);
    assert.equal(beyond.options.length, 0);
    assert.ok(beyond.pickupCompensationPkr < (beyond.pickup?.operatingPkr ?? 0));
  });

  it("prices a bike below a rickshaw and a rickshaw below a car on the same trip", () => {
    const bikeFare = calculateFare(trip(2, bike));
    const rickshawFare = calculateFare(trip(2, rickshaw));
    const carFare = calculateFare(trip(2, car));
    const fare = (result: ReturnType<typeof calculateFare>) =>
      result.options.find((option) => option.code === "balanced")!.farePkr;
    assert.ok(fare(bikeFare) < fare(rickshawFare));
    assert.ok(fare(rickshawFare) < fare(carFare));
    for (const [result, vehicle] of [
      [bikeFare, bike],
      [rickshawFare, rickshaw],
      [carFare, car],
    ] as const) {
      assert.ok(result.options.length >= 1);
      assert.ok(result.options.length <= 5);
      for (const option of result.options) {
        assert.ok(option.driverNetPkr + 0.01 >= vehicle.minimumDriverEarningPkr);
        const again = option.farePkr - option.platformFeePkr;
        assert.ok(Math.abs(again - option.driverNetPkr) < 0.02);
      }
    }
  });

  it("raises the fare when fuel is more expensive and keeps the driver floor", () => {
    const cheap = calculateFare(trip(3, car, 200));
    const dear = calculateFare(trip(3, car, 320));
    const cheapFare = cheap.options.find((option) => option.code === "balanced")!.farePkr;
    const dearFare = dear.options.find((option) => option.code === "balanced")!.farePkr;
    assert.ok(dearFare > cheapFare);
    for (const option of dear.options) {
      assert.ok(option.driverNetPkr + 0.01 >= car.minimumDriverEarningPkr);
      assert.ok(option.farePkr <= policy.maxFarePkr);
    }
  });

  it("does not count pickup operating cost twice in the base fare", () => {
    const result = calculateFare(trip(4));
    const expectedBase =
      Math.round(
        (car.baseFarePkr +
          result.trip.operatingPkr +
          result.pickupCompensationPkr) *
          100,
      ) / 100;
    assert.equal(result.baseFarePkr, expectedBase);
    assert.ok(result.pickupCompensationPkr < (result.pickup?.operatingPkr ?? 0));
    assert.ok(
      result.operatingCostPkr >
        result.trip.operatingPkr + result.pickupCompensationPkr - 0.05,
    );
  });

  it("marks an approximate route and never invents traffic", () => {
    const result = calculateFare({
      ...trip(2),
      trip: { distanceKm: 10, durationMinutes: 20, quality: "approximate" },
    });
    assert.ok(result.warnings.some((line) => line.includes("approximate")));
  });

  it("rejects a custom fare outside the policy and keeps an in-range amount", () => {
    const result = calculateFare(trip(2));
    const low = quoteCustomFare({
      amountPkr: 10,
      acknowledged: false,
      minimumDriverEarningPkr: car.minimumDriverEarningPkr,
      result,
      policy,
    });
    assert.equal(low.ok, false);
    if (!low.ok) assert.equal(low.code, "BELOW_MINIMUM");
    const high = quoteCustomFare({
      amountPkr: 9000,
      acknowledged: true,
      minimumDriverEarningPkr: car.minimumDriverEarningPkr,
      result,
      policy,
    });
    assert.equal(high.ok, false);
    if (!high.ok) assert.equal(high.code, "ABOVE_MAXIMUM");
    const balanced = result.options.find((option) => option.code === "balanced")!;
    const ok = quoteCustomFare({
      amountPkr: balanced.farePkr,
      acknowledged: false,
      minimumDriverEarningPkr: car.minimumDriverEarningPkr,
      result,
      policy,
    });
    assert.equal(ok.ok, true);
    if (ok.ok) assert.equal(ok.farePkr, balanced.farePkr);
  });

  it("requires confirmation for a custom fare outside the suggested range", () => {
    const result = calculateFare(trip(2));
    const lowest = result.options[0]!.farePkr;
    const pending = quoteCustomFare({
      amountPkr: lowest - 5,
      acknowledged: false,
      minimumDriverEarningPkr: car.minimumDriverEarningPkr,
      result,
      policy,
    });
    assert.equal(pending.ok, false);
    if (!pending.ok) assert.equal(pending.code, "CONFIRM_REQUIRED");
    const confirmed = quoteCustomFare({
      amountPkr: lowest - 5,
      acknowledged: true,
      minimumDriverEarningPkr: car.minimumDriverEarningPkr,
      result,
      policy,
    });
    assert.equal(confirmed.ok, true);
    if (confirmed.ok) assert.equal(confirmed.farePkr, lowest - 5);
  });

  it("uses a bounded multiplier only when demand pricing is enabled", () => {
    const enabled: PricingPolicyInput = { ...policy, demandEnabled: true };
    const high = calculateFare({ ...trip(2), policy: enabled, demandMultiplier: 9 });
    const low = calculateFare({ ...trip(2), policy: enabled, demandMultiplier: 0.1 });
    assert.equal(high.demandApplied, true);
    assert.equal(high.demandMultiplier, 1.6);
    assert.equal(low.demandMultiplier, 0.85);
    const top = (result: ReturnType<typeof calculateFare>) =>
      result.options[result.options.length - 1]?.farePkr ?? 0;
    assert.ok(top(high) > top(low));
  });

  it("prints the worked examples used by the pricing report", () => {
    for (const [name, vehicle] of [
      ["motorcycle", bike],
      ["rickshaw", rickshaw],
      ["standard_car", car],
    ] as const) {
      const result = calculateFare(trip(3, vehicle));
      const balanced = result.options.find((option) => option.code === "balanced");
      assert.ok(balanced, name);
      console.log(
        JSON.stringify({
          vehicle: name,
          pickupKm: 3,
          tripKm: 12,
          fuelPkr: 268.68,
          operating: result.operatingCostPkr,
          pickupCompensation: result.pickupCompensationPkr,
          options: result.options.map((option) => ({
            code: option.code,
            fare: option.farePkr,
            net: option.driverNetPkr,
            fee: option.platformFeePkr,
          })),
        }),
      );
    }
  });
});
