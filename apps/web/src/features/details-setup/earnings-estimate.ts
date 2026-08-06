/**
 * Illustrative monthly earning expectation for seat-sharing cars in PKR.
 * Not a guarantee — used only to set expectations during details setup.
 */

export type VehiclePresetId =
  | "alto"
  | "cultus"
  | "wagonr"
  | "city"
  | "corolla"
  | "civic"
  | "sportage"
  | "bike"
  | "other";

export type VehiclePreset = {
  id: VehiclePresetId;
  label: string;
  brand: string;
  model: string;
  vehicleType: "car" | "bike" | "suv";
  defaultSeats: number;
  /** Typical shared-seat day rate factor (PKR / seat / day). */
  seatDayShare: number;
  /** Expected seat fill rate 0–1. */
  fillRate: number;
};

export const VEHICLE_PRESETS: VehiclePreset[] = [
  {
    id: "alto",
    label: "Suzuki Alto",
    brand: "Suzuki",
    model: "Alto",
    vehicleType: "car",
    defaultSeats: 3,
    seatDayShare: 380,
    fillRate: 0.78,
  },
  {
    id: "cultus",
    label: "Suzuki Cultus",
    brand: "Suzuki",
    model: "Cultus",
    vehicleType: "car",
    defaultSeats: 3,
    seatDayShare: 400,
    fillRate: 0.76,
  },
  {
    id: "wagonr",
    label: "Suzuki Wagon R",
    brand: "Suzuki",
    model: "Wagon R",
    vehicleType: "car",
    defaultSeats: 3,
    seatDayShare: 390,
    fillRate: 0.75,
  },
  {
    id: "city",
    label: "Honda City",
    brand: "Honda",
    model: "City",
    vehicleType: "car",
    defaultSeats: 3,
    seatDayShare: 460,
    fillRate: 0.72,
  },
  {
    id: "corolla",
    label: "Toyota Corolla",
    brand: "Toyota",
    model: "Corolla",
    vehicleType: "car",
    defaultSeats: 3,
    seatDayShare: 500,
    fillRate: 0.91, // ≈ Rs 30k / month expectation
  },
  {
    id: "civic",
    label: "Honda Civic",
    brand: "Honda",
    model: "Civic",
    vehicleType: "car",
    defaultSeats: 3,
    seatDayShare: 500,
    fillRate: 0.7,
  },
  {
    id: "sportage",
    label: "Kia Sportage",
    brand: "Kia",
    model: "Sportage",
    vehicleType: "suv",
    defaultSeats: 3,
    seatDayShare: 520,
    fillRate: 0.58,
  },
  {
    id: "bike",
    label: "Motorbike",
    brand: "Bike",
    model: "Standard",
    vehicleType: "bike",
    defaultSeats: 1,
    seatDayShare: 320,
    fillRate: 0.85,
  },
  {
    id: "other",
    label: "Other car",
    brand: "Other",
    model: "Car",
    vehicleType: "car",
    defaultSeats: 3,
    seatDayShare: 420,
    fillRate: 0.68,
  },
];

const WORK_DAYS_PER_MONTH = 22;

export type EarningsInput = {
  seats: number;
  seatDayShare: number;
  fillRate: number;
  workDays?: number;
};

export type EarningsEstimate = {
  monthlyPkr: number;
  dailyPkr: number;
  workDays: number;
  seats: number;
  fillRate: number;
  formulaLabel: string;
};

export function estimateMonthlyEarnings(input: EarningsInput): EarningsEstimate {
  const seats = Math.max(1, Math.min(6, Math.round(input.seats)));
  const workDays = input.workDays ?? WORK_DAYS_PER_MONTH;
  const fill = Math.min(1, Math.max(0.2, input.fillRate));
  const share = Math.max(100, input.seatDayShare);

  // seats × share/day × days × fill
  const monthly = Math.round(seats * share * workDays * fill);
  const daily = Math.round(monthly / workDays);

  return {
    monthlyPkr: monthly,
    dailyPkr: daily,
    workDays,
    seats,
    fillRate: fill,
    formulaLabel: `${seats} seats × Rs ${share}/day × ${workDays} days × ${Math.round(fill * 100)}% fill`,
  };
}

export function estimateForPreset(
  presetId: VehiclePresetId,
  seatsOverride?: number,
): EarningsEstimate {
  const preset =
    VEHICLE_PRESETS.find((p) => p.id === presetId) ?? VEHICLE_PRESETS[8]!;
  return estimateMonthlyEarnings({
    seats: seatsOverride ?? preset.defaultSeats,
    seatDayShare: preset.seatDayShare,
    fillRate: preset.fillRate,
  });
}

/** Sum expectation across multiple vehicles (not additive of time — take primary). */
export function estimateFleet(
  vehicles: Array<{
    presetId?: VehiclePresetId;
    seats?: number;
    seatDayShare?: number;
    fillRate?: number;
  }>,
): EarningsEstimate {
  if (!vehicles.length) {
    return estimateForPreset("corolla");
  }
  // Primary = highest monthly estimate (main daily car).
  let best = estimateForPreset("other", 1);
  for (const v of vehicles) {
    const preset = VEHICLE_PRESETS.find((p) => p.id === v.presetId);
    const est = estimateMonthlyEarnings({
      seats: v.seats ?? preset?.defaultSeats ?? 3,
      seatDayShare: v.seatDayShare ?? preset?.seatDayShare ?? 420,
      fillRate: v.fillRate ?? preset?.fillRate ?? 0.7,
    });
    if (est.monthlyPkr > best.monthlyPkr) best = est;
  }
  return best;
}

export function formatPkr(amount: number) {
  return `Rs ${amount.toLocaleString("en-PK")}`;
}
