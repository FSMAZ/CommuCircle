/**
 * Deterministic fare math. Fuel prices, vehicle costs, and policy numbers
 * are inputs. This file does not contain a fuel-price table.
 */

export type FuelKind = "petrol" | "diesel" | "cng" | "electric";

export type DistanceQuality = "road" | "approximate" | "unavailable";

export type VehicleProfile = {
  code: string;
  label: string;
  fuelKind: FuelKind;
  kmPerUnit: number;
  maintenancePkrPerKm: number;
  depreciationPkrPerKm: number;
  driverTimePkrPerMinute: number;
  baseFarePkr: number;
  minimumFarePkr: number;
  minimumDriverEarningPkr: number;
  seats: number;
  version: number;
};

export type PickupBand = {
  maxKm: number | null;
  factor: number;
  label: string;
  eligible: boolean;
};

export type StrategySpec = {
  code: "competitive" | "balanced" | "fair" | "priority" | "premium";
  label: string;
  /** Driver net target as a multiple of full operating cost (trip + pickup). */
  netMultiple: number;
};

export type PricingPolicyInput = {
  version: number;
  commissionRate: number;
  roundToPkr: number;
  minFarePkr: number;
  maxFarePkr: number;
  maxPickupKm: number;
  demandEnabled: boolean;
  demandMin: number;
  demandMax: number;
  pickupBands: PickupBand[];
  strategies: StrategySpec[];
};

export type LegInput = {
  distanceKm: number;
  durationMinutes: number;
  quality: DistanceQuality;
};

export type FareInput = {
  vehicle: VehicleProfile;
  fuelPricePkr: number;
  trip: LegInput;
  pickup: LegInput | null;
  tollsPkr: number;
  /** Ignored unless the policy has demand enabled. Never invent a signal. */
  demandMultiplier: number | null;
  policy: PricingPolicyInput;
};

export type LegCost = {
  distanceKm: number;
  durationMinutes: number;
  quality: DistanceQuality;
  fuelPkr: number;
  vehiclePkr: number;
  timePkr: number;
  operatingPkr: number;
};

export type FareOption = {
  code: StrategySpec["code"];
  label: string;
  farePkr: number;
  driverNetPkr: number;
  platformFeePkr: number;
  operatingCostPkr: number;
  earningsPerHourPkr: number | null;
  earningsPerKmPkr: number | null;
  pickupKm: number;
  pickupMinutes: number;
  tripKm: number;
  tripMinutes: number;
  deltaFromBalancedPkr: number | null;
};

export type FareResult = {
  trip: LegCost;
  pickup: LegCost | null;
  pickupCompensationPkr: number;
  pickupBand: string | null;
  baseFarePkr: number;
  demandMultiplier: number;
  demandApplied: boolean;
  tollsPkr: number;
  operatingCostPkr: number;
  eligible: boolean;
  warnings: string[];
  options: FareOption[];
  passenger: {
    tripChargePkr: number;
    pickupAdjustmentPkr: number;
    demandAdjustmentPkr: number;
    tollsPkr: number;
  };
};

export type CustomQuote =
  | {
      ok: true;
      farePkr: number;
      driverNetPkr: number;
      platformFeePkr: number;
      operatingCostPkr: number;
      surplusPkr: number;
      earningsPerHourPkr: number | null;
      deltaFromBalancedPkr: number | null;
      needsConfirm: boolean;
    }
  | {
      ok: false;
      code: string;
      message: string;
      needsConfirm?: boolean;
      preview?: {
        farePkr: number;
        driverNetPkr: number;
        surplusPkr: number;
        earningsPerHourPkr: number | null;
      };
    };

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function roundPkr(amount: number, step: number) {
  const size = step > 0 ? step : 1;
  return Math.round(amount / size) * size;
}

function legCost(
  leg: LegInput,
  vehicle: VehicleProfile,
  fuelPricePkr: number,
): LegCost {
  const km = Math.max(0, leg.distanceKm);
  const minutes = Math.max(0, leg.durationMinutes);
  const fuel = vehicle.kmPerUnit > 0 ? (km / vehicle.kmPerUnit) * fuelPricePkr : 0;
  const vehiclePkr =
    km * (vehicle.maintenancePkrPerKm + vehicle.depreciationPkrPerKm);
  const time = minutes * vehicle.driverTimePkrPerMinute;
  return {
    distanceKm: round2(km),
    durationMinutes: round2(minutes),
    quality: leg.quality,
    fuelPkr: round2(fuel),
    vehiclePkr: round2(vehiclePkr),
    timePkr: round2(time),
    operatingPkr: round2(fuel + vehiclePkr + time),
  };
}

function bandFor(km: number, bands: PickupBand[]): PickupBand | null {
  const sorted = [...bands].sort((a, b) => {
    if (a.maxKm == null) return 1;
    if (b.maxKm == null) return -1;
    return a.maxKm - b.maxKm;
  });
  for (const band of sorted) {
    if (band.maxKm == null || km <= band.maxKm + 1e-9) return band;
  }
  return sorted[sorted.length - 1] ?? null;
}

function perHour(net: number, minutes: number) {
  if (minutes <= 0) return null;
  return round2((net / minutes) * 60);
}

function perKm(net: number, km: number) {
  if (km <= 0) return null;
  return round2(net / km);
}

export function calculateFare(input: FareInput): FareResult {
  const { vehicle, policy } = input;
  const warnings: string[] = [];
  const trip = legCost(input.trip, vehicle, input.fuelPricePkr);
  const pickup = input.pickup
    ? legCost(input.pickup, vehicle, input.fuelPricePkr)
    : null;

  if (input.trip.quality === "approximate") {
    warnings.push(
      "Trip distance is approximate. Road routing was unavailable, so this is not an exact road distance.",
    );
  }
  if (pickup?.quality === "approximate") {
    warnings.push(
      "Pickup distance is approximate. Road routing was unavailable.",
    );
  }
  if (!pickup) {
    warnings.push(
      "Driver location was not provided, so pickup compensation is zero.",
    );
  }

  const band = pickup ? bandFor(pickup.distanceKm, policy.pickupBands) : null;
  const factor = band ? Math.min(1, Math.max(0, band.factor)) : 0;
  const pickupCompensationPkr = round2((pickup?.operatingPkr ?? 0) * factor);

  let eligible = true;
  if (pickup && pickup.distanceKm > policy.maxPickupKm) {
    eligible = false;
    warnings.push(
      `Pickup is ${pickup.distanceKm} km, past the ${policy.maxPickupKm} km limit. This offer is suppressed.`,
    );
  } else if (band && !band.eligible) {
    eligible = false;
    warnings.push(
      `Pickup band “${band.label}” is not eligible under the current policy.`,
    );
  }

  const tripChargePkr = round2(vehicle.baseFarePkr + trip.operatingPkr);
  const baseFarePkr = round2(tripChargePkr + pickupCompensationPkr);

  let demandApplied = false;
  let demandMultiplier = 1;
  if (policy.demandEnabled && input.demandMultiplier != null) {
    demandApplied = true;
    demandMultiplier = Math.min(
      policy.demandMax,
      Math.max(policy.demandMin, input.demandMultiplier),
    );
  } else if (input.demandMultiplier != null && !policy.demandEnabled) {
    warnings.push(
      "A demand figure was supplied, but demand pricing is off. Multiplier 1 was used.",
    );
  }

  const demandAdjustmentPkr = round2(baseFarePkr * demandMultiplier - baseFarePkr);
  const tollsPkr = round2(Math.max(0, input.tollsPkr));
  const operatingCostPkr = round2(
    trip.operatingPkr + (pickup?.operatingPkr ?? 0),
  );
  const keep = 1 - policy.commissionRate;
  const workMinutes = trip.durationMinutes + (pickup?.durationMinutes ?? 0);
  const workKm = trip.distanceKm + (pickup?.distanceKm ?? 0);

  const options: FareOption[] = [];
  if (eligible && keep > 0) {
    const floorNet = Math.max(0, vehicle.minimumDriverEarningPkr);
    let lastFare = 0;
    for (const strategy of policy.strategies) {
      const demandScale = demandApplied ? demandMultiplier : 1;
      const targetNet =
        Math.max(operatingCostPkr * strategy.netMultiple, floorNet) * demandScale;
      const gross = targetNet / keep;
      const floorGross = Math.max(
        gross,
        baseFarePkr * demandMultiplier + tollsPkr,
        vehicle.minimumFarePkr,
        policy.minFarePkr,
      );
      if (floorGross > policy.maxFarePkr) continue;
      const farePkr = roundPkr(floorGross, policy.roundToPkr);
      if (farePkr < policy.minFarePkr || farePkr > policy.maxFarePkr) continue;
      if (farePkr <= lastFare) continue;
      const platformFeePkr = round2(farePkr * policy.commissionRate);
      const driverNetPkr = round2(farePkr - platformFeePkr);
      if (driverNetPkr + 0.01 < floorNet) continue;
      lastFare = farePkr;
      options.push({
        code: strategy.code,
        label: strategy.label,
        farePkr,
        driverNetPkr,
        platformFeePkr,
        operatingCostPkr,
        earningsPerHourPkr: perHour(driverNetPkr, workMinutes),
        earningsPerKmPkr: perKm(driverNetPkr, workKm),
        pickupKm: pickup?.distanceKm ?? 0,
        pickupMinutes: pickup?.durationMinutes ?? 0,
        tripKm: trip.distanceKm,
        tripMinutes: trip.durationMinutes,
        deltaFromBalancedPkr: null,
      });
    }
    const balanced = options.find((option) => option.code === "balanced");
    if (balanced) {
      for (const option of options) {
        option.deltaFromBalancedPkr = option.farePkr - balanced.farePkr;
      }
    }
  }

  return {
    trip,
    pickup,
    pickupCompensationPkr,
    pickupBand: band?.label ?? null,
    baseFarePkr,
    demandMultiplier,
    demandApplied,
    tollsPkr,
    operatingCostPkr,
    eligible,
    warnings,
    options,
    passenger: {
      tripChargePkr,
      pickupAdjustmentPkr: pickupCompensationPkr,
      demandAdjustmentPkr,
      tollsPkr,
    },
  };
}

export function quoteCustomFare(input: {
  amountPkr: number;
  acknowledged: boolean;
  minimumDriverEarningPkr: number;
  result: FareResult;
  policy: PricingPolicyInput;
}): CustomQuote {
  const amount = input.amountPkr;
  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      ok: false,
      code: "INVALID_AMOUNT",
      message: "Enter a fare above zero in PKR.",
    };
  }
  if (Math.abs(amount - round2(amount)) > 1e-9) {
    return {
      ok: false,
      code: "INVALID_AMOUNT",
      message: "Use at most two decimal places.",
    };
  }
  if (!input.result.eligible) {
    return {
      ok: false,
      code: "NOT_ELIGIBLE",
      message: input.result.warnings[0] ?? "This pickup cannot be offered.",
    };
  }
  if (amount < input.policy.minFarePkr) {
    return {
      ok: false,
      code: "BELOW_MINIMUM",
      message: `The minimum fare is Rs ${input.policy.minFarePkr}.`,
    };
  }
  if (amount > input.policy.maxFarePkr) {
    return {
      ok: false,
      code: "ABOVE_MAXIMUM",
      message: `The maximum fare is Rs ${input.policy.maxFarePkr}.`,
    };
  }
  const platformFeePkr = round2(amount * input.policy.commissionRate);
  const driverNetPkr = round2(amount - platformFeePkr);
  if (driverNetPkr + 0.01 < input.minimumDriverEarningPkr) {
    return {
      ok: false,
      code: "BELOW_DRIVER_FLOOR",
      message: `After commission the driver would earn Rs ${driverNetPkr}, below the Rs ${input.minimumDriverEarningPkr} floor.`,
    };
  }
  const surplusPkr = round2(driverNetPkr - input.result.operatingCostPkr);
  const workMinutes =
    input.result.trip.durationMinutes +
    (input.result.pickup?.durationMinutes ?? 0);
  const balanced = input.result.options.find((option) => option.code === "balanced");
  const lowest = input.result.options[0];
  const highest = input.result.options[input.result.options.length - 1];
  const needsConfirm = Boolean(
    (lowest && amount < lowest.farePkr) || (highest && amount > highest.farePkr),
  );
  const preview = {
    farePkr: amount,
    driverNetPkr,
    surplusPkr,
    earningsPerHourPkr: perHour(driverNetPkr, workMinutes),
  };
  if (needsConfirm && !input.acknowledged) {
    return {
      ok: false,
      code: "CONFIRM_REQUIRED",
      message: amount < (lowest?.farePkr ?? amount)
        ? "This is below every suggested fare. Confirm to send it."
        : "This is above every suggested fare. Confirm to send it.",
      needsConfirm: true,
      preview,
    };
  }
  return {
    ok: true,
    farePkr: amount,
    driverNetPkr,
    platformFeePkr,
    operatingCostPkr: input.result.operatingCostPkr,
    surplusPkr,
    earningsPerHourPkr: preview.earningsPerHourPkr,
    deltaFromBalancedPkr: balanced ? amount - balanced.farePkr : null,
    needsConfirm,
  };
}

export function passengerView(result: FareResult) {
  return {
    estimate: true,
    distanceQuality: result.trip.quality,
    traffic: "unavailable" as const,
    tripKm: result.trip.distanceKm,
    tripMinutes: result.trip.durationMinutes,
    pickupKm: result.pickup?.distanceKm ?? 0,
    pickupMinutes: result.pickup?.durationMinutes ?? 0,
    pickupBand: result.pickupBand,
    tripChargePkr: result.passenger.tripChargePkr,
    pickupAdjustmentPkr: result.passenger.pickupAdjustmentPkr,
    demandAdjustmentPkr: result.passenger.demandAdjustmentPkr,
    demandApplied: result.demandApplied,
    tollsPkr: result.passenger.tollsPkr,
    options: result.options.map((option) => ({
      code: option.code,
      label: option.label,
      farePkr: option.farePkr,
      deltaFromBalancedPkr: option.deltaFromBalancedPkr,
    })),
    warnings: result.warnings,
    eligible: result.eligible,
  };
}
