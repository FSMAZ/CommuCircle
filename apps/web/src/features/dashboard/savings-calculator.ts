import {
  DEFAULT_KM_PER_LITER,
  FUEL_PRICES_PKR,
  PLATFORM_PRICING,
  farePkrForDistanceKm,
  formatPkr,
  perKmPkrForVehicle,
  type FuelType,
  type VehicleFuelProfile,
} from "@/lib/commute-pricing";

export type SavingsRole = "rider" | "driver";
export type SavingsPeriod = "week" | "month" | "quarter";

/** Typical ride-hail reference in Karachi (PKR / km, one seat). */
export const DEFAULT_RIDE_HAIL_PKR_PER_KM = 45;

export type SavingsCalculatorInput = {
  role: SavingsRole;
  /** One-way corridor distance (km). */
  distanceKmOneWay: number;
  daysPerWeek: number;
  /** Usually 2 — morning + evening. */
  tripsPerDay: number;
  fuelType: FuelType;
  kmPerLiter: number;
  /** Captain: average seats filled per run. */
  seatsFilled: number;
  /** Compare against ride-hail instead of own-car fuel (Circler). */
  compareMode: "own_car" | "ride_hail";
  rideHailPkrPerKm: number;
};

export type SavingsBreakdown = {
  distanceKmRoundTrip: number;
  tripsPerWeek: number;
  commuteCostPerTrip: number;
  alternativeCostPerTrip: number;
  savedPerTrip: number;
  savedWeekly: number;
  savedMonthly: number;
  savedQuarterly: number;
  savedYearly: number;
  /** Captain-only detail */
  fuelCostPerTrip: number;
  fareIncomePerTrip: number;
  netPerTrip: number;
  perKmSeat: number;
  petrolPkrPerLiter: number;
};

export const DEFAULT_SAVINGS_INPUT: SavingsCalculatorInput = {
  role: "rider",
  distanceKmOneWay: 18,
  daysPerWeek: 5,
  tripsPerDay: 2,
  fuelType: "petrol",
  kmPerLiter: 11,
  seatsFilled: 2,
  compareMode: "ride_hail",
  rideHailPkrPerKm: DEFAULT_RIDE_HAIL_PKR_PER_KM,
};

function vehicleProfile(input: SavingsCalculatorInput): VehicleFuelProfile {
  return {
    fuelType: input.fuelType,
    kmPerLiter: input.kmPerLiter,
  };
}

function soloFuelCostPerTrip(
  distanceKmRoundTrip: number,
  input: SavingsCalculatorInput,
): number {
  const fuel = FUEL_PRICES_PKR[input.fuelType];
  const mileage =
    input.kmPerLiter > 0
      ? input.kmPerLiter
      : DEFAULT_KM_PER_LITER[input.fuelType];
  const liters = distanceKmRoundTrip / mileage;
  return Math.round(liters * fuel);
}

function rideHailCostPerTrip(
  distanceKmRoundTrip: number,
  pkrPerKm: number,
): number {
  const raw = distanceKmRoundTrip * pkrPerKm;
  return Math.round(raw / PLATFORM_PRICING.roundToPkr) * PLATFORM_PRICING.roundToPkr;
}

/** Advanced savings engine — Circler vs Captain, week/month/quarter roll-ups. */
export function computeSavingsBreakdown(
  input: SavingsCalculatorInput,
): SavingsBreakdown {
  const distanceKmRoundTrip = Math.max(0, input.distanceKmOneWay * 2);
  const tripsPerWeek = Math.max(0, input.daysPerWeek * input.tripsPerDay);
  const vehicle = vehicleProfile(input);
  const perKmSeat = perKmPkrForVehicle(vehicle);
  const seatFare = farePkrForDistanceKm(
    input.distanceKmOneWay,
    PLATFORM_PRICING,
    perKmSeat,
  );

  const fuelCostPerTrip = soloFuelCostPerTrip(distanceKmRoundTrip, input);

  if (input.role === "rider") {
    const alternativeCostPerTrip =
      input.compareMode === "ride_hail"
        ? rideHailCostPerTrip(distanceKmRoundTrip, input.rideHailPkrPerKm)
        : fuelCostPerTrip;
    const commuteCostPerTrip = seatFare;
    const savedPerTrip = Math.max(
      0,
      alternativeCostPerTrip - commuteCostPerTrip,
    );
    return rollUp({
      distanceKmRoundTrip,
      tripsPerWeek,
      commuteCostPerTrip,
      alternativeCostPerTrip,
      savedPerTrip,
      fuelCostPerTrip,
      fareIncomePerTrip: 0,
      netPerTrip: savedPerTrip,
      perKmSeat,
    });
  }

  // Captain: sharing seats offsets your fuel; savings = passenger income − empty-seat waste avoided
  const seats = Math.max(1, Math.min(4, input.seatsFilled));
  const fareIncomePerTrip = seatFare * seats;
  const netPerTrip = fareIncomePerTrip - fuelCostPerTrip;
  const alternativeCostPerTrip = fuelCostPerTrip;
  const commuteCostPerTrip = Math.max(0, fuelCostPerTrip - fareIncomePerTrip);
  const savedPerTrip = Math.max(0, netPerTrip);

  return rollUp({
    distanceKmRoundTrip,
    tripsPerWeek,
    commuteCostPerTrip,
    alternativeCostPerTrip,
    savedPerTrip,
    fuelCostPerTrip,
    fareIncomePerTrip,
    netPerTrip,
    perKmSeat,
  });
}

function rollUp(base: {
  distanceKmRoundTrip: number;
  tripsPerWeek: number;
  commuteCostPerTrip: number;
  alternativeCostPerTrip: number;
  savedPerTrip: number;
  fuelCostPerTrip: number;
  fareIncomePerTrip: number;
  netPerTrip: number;
  perKmSeat: number;
}): SavingsBreakdown {
  const { tripsPerWeek, savedPerTrip } = base;
  return {
    ...base,
    savedWeekly: savedPerTrip * tripsPerWeek,
    savedMonthly: Math.round(savedPerTrip * tripsPerWeek * 4.33),
    savedQuarterly: Math.round(savedPerTrip * tripsPerWeek * 13),
    savedYearly: Math.round(savedPerTrip * tripsPerWeek * 52),
    petrolPkrPerLiter: FUEL_PRICES_PKR.petrol,
  };
}

export function savedForPeriod(
  breakdown: SavingsBreakdown,
  period: SavingsPeriod,
): number {
  switch (period) {
    case "week":
      return breakdown.savedWeekly;
    case "month":
      return breakdown.savedMonthly;
    case "quarter":
      return breakdown.savedQuarterly;
    default:
      return breakdown.savedMonthly;
  }
}

export { formatPkr };

export const SAVINGS_STORAGE_KEY = "cc_savings_calculator_v1";
