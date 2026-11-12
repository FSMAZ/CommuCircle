/**
 * Offline fallback seat math for corridor tables and savings when the API
 * fare engine is unavailable. Prefer `/v1/me/pricing/estimate` for offers.
 * These numbers mirror the last admin-verified seed — they are NOT live.
 * Update only as a safe fallback after admin publishes a new FuelPrice.
 */

export const PLATFORM_PRICING = {
  /** Last admin-verified petrol seed (PKR / litre). Not a live pump feed. */
  petrolPkrPerLiter: 268.68,
  /** Typical shared sedan mix (city + corridor). */
  kmPerLiter: 11,
  /** One seat’s share of fuel for the km they ride. */
  seatFuelShare: 0.5,
  /** Flat boarding / platform fee per seat ride. */
  baseBoardingPkr: 35,
  minFarePkr: 50,
  maxFarePkr: 2500,
  roundToPkr: 5,
} as const;

/** Fuel price reference in PKR per litre (or per kg for CNG / unit for EV). */
export const FUEL_PRICES_PKR = {
  petrol: 268.68,
  diesel: 276.5,
  hybrid: 268.68,
  cng: 190,
  electric: 60,
} as const;

export type FuelType = keyof typeof FUEL_PRICES_PKR;

/** Sensible default mileage (km per litre / kg / unit) by fuel type. */
export const DEFAULT_KM_PER_LITER: Record<FuelType, number> = {
  petrol: 11,
  diesel: 13,
  hybrid: 20,
  cng: 16,
  electric: 8,
};

export type VehicleFuelProfile = {
  fuelType?: FuelType | null;
  /** Real-world mileage the Captain enters (km per litre / kg / unit). */
  kmPerLiter?: number | null;
};

/**
 * Per-km seat cost derived from the *Captain's actual vehicle* — fuel type
 * price ÷ its mileage × the single-seat fuel share. Falls back to the platform
 * sedan reference when the Captain hasn't entered mileage yet.
 */
export function perKmPkrForVehicle(
  vehicle?: VehicleFuelProfile | null,
  cfg = PLATFORM_PRICING,
): number {
  const fuel = (vehicle?.fuelType ?? "petrol") as FuelType;
  const price = FUEL_PRICES_PKR[fuel] ?? cfg.petrolPkrPerLiter;
  const mileage =
    vehicle?.kmPerLiter && vehicle.kmPerLiter > 0
      ? vehicle.kmPerLiter
      : DEFAULT_KM_PER_LITER[fuel] ?? cfg.kmPerLiter;
  return (price / mileage) * cfg.seatFuelShare;
}

/**
 * System-suggested seat fare for a single rider's pickup → drop distance,
 * using the Captain's vehicle economics. This is the number CommuCircle
 * proposes; either side can then counter and negotiate in chat.
 */
export function suggestSeatFarePkr(
  distanceKm: number,
  vehicle?: VehicleFuelProfile | null,
  cfg = PLATFORM_PRICING,
): number {
  const km = Math.max(0, distanceKm);
  const raw = cfg.baseBoardingPkr + km * perKmPkrForVehicle(vehicle, cfg);
  const rounded = Math.round(raw / cfg.roundToPkr) * cfg.roundToPkr;
  return Math.min(cfg.maxFarePkr, Math.max(cfg.minFarePkr, rounded));
}

export type LatLng = { lat: number; lng: number };

export type RoutePoint = LatLng & {
  id: string;
  label: string;
  kind: "home" | "pickup" | "dropoff" | "destination";
};

export type SegmentFare = {
  fromId: string;
  toId: string;
  fromLabel: string;
  toLabel: string;
  distanceKm: number;
  farePkr: number;
};

export type RouteFareTable = {
  petrolPkrPerLiter: number;
  perKmPkr: number;
  baseBoardingPkr: number;
  totalDistanceKm: number;
  fullRouteFarePkr: number;
  /** Ordered points home → … → destination */
  points: RoutePoint[];
  /** Adjacent segment fares */
  segments: SegmentFare[];
  /** Fare from each point to destination (how far they ride) */
  toDestination: Array<{
    fromId: string;
    fromLabel: string;
    distanceKm: number;
    farePkr: number;
  }>;
};

export function haversineKm(a: LatLng, b: LatLng) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Road-ish multiplier for city corridors (haversine undercounts turns). */
const ROAD_FACTOR = 1.25;

export function platformPerKmPkr(
  cfg = PLATFORM_PRICING,
): number {
  return (cfg.petrolPkrPerLiter / cfg.kmPerLiter) * cfg.seatFuelShare;
}

export function farePkrForDistanceKm(
  distanceKm: number,
  cfg = PLATFORM_PRICING,
  perKmOverride?: number,
): number {
  const km = Math.max(0, distanceKm);
  const perKm = perKmOverride ?? platformPerKmPkr(cfg);
  const raw = cfg.baseBoardingPkr + km * perKm;
  const rounded =
    Math.round(raw / cfg.roundToPkr) * cfg.roundToPkr;
  return Math.min(
    cfg.maxFarePkr,
    Math.max(cfg.minFarePkr, rounded),
  );
}

export function formatPkr(amount: number) {
  return `Rs ${amount.toLocaleString("en-PK")}`;
}

export function pathDistanceKm(points: LatLng[]) {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += haversineKm(points[i - 1]!, points[i]!) * ROAD_FACTOR;
  }
  return total;
}

export function buildRouteFareTable(input: {
  home: LatLng & { address: string };
  destination: LatLng & { address: string };
  stops: Array<
    LatLng & { id: string; address: string; kind: "pickup" | "dropoff" }
  >;
  /** When present, fares use the Captain's real vehicle economics. */
  vehicle?: VehicleFuelProfile | null;
}): RouteFareTable | null {
  const perKm = perKmPkrForVehicle(input.vehicle);
  const fareFor = (km: number) => farePkrForDistanceKm(km, PLATFORM_PRICING, perKm);
  const pickups = input.stops.filter((s) => s.kind === "pickup");
  const dropoffs = input.stops.filter((s) => s.kind === "dropoff");

  const points: RoutePoint[] = [
    {
      id: "home",
      label: shortLabel(input.home.address),
      kind: "home",
      lat: input.home.lat,
      lng: input.home.lng,
    },
    ...pickups.map((s) => ({
      id: s.id,
      label: shortLabel(s.address),
      kind: "pickup" as const,
      lat: s.lat,
      lng: s.lng,
    })),
    ...dropoffs.map((s) => ({
      id: s.id,
      label: shortLabel(s.address),
      kind: "dropoff" as const,
      lat: s.lat,
      lng: s.lng,
    })),
    {
      id: "destination",
      label: shortLabel(input.destination.address),
      kind: "destination",
      lat: input.destination.lat,
      lng: input.destination.lng,
    },
  ];

  if (points.length < 2) return null;

  const segments: SegmentFare[] = [];
  for (let i = 1; i < points.length; i += 1) {
    const from = points[i - 1]!;
    const to = points[i]!;
    const distanceKm = haversineKm(from, to) * ROAD_FACTOR;
    segments.push({
      fromId: from.id,
      toId: to.id,
      fromLabel: from.label,
      toLabel: to.label,
      distanceKm,
      farePkr: fareFor(distanceKm),
    });
  }

  const totalDistanceKm = segments.reduce((s, x) => s + x.distanceKm, 0);
  const cumKm: number[] = [0];
  for (const seg of segments) {
    cumKm.push(cumKm[cumKm.length - 1]! + seg.distanceKm);
  }

  const toDestination = points.slice(0, -1).map((p, index) => {
    const distanceKm = totalDistanceKm - (cumKm[index] ?? 0);
    return {
      fromId: p.id,
      fromLabel: p.label,
      distanceKm,
      farePkr: fareFor(distanceKm),
    };
  });

  return {
    petrolPkrPerLiter: PLATFORM_PRICING.petrolPkrPerLiter,
    perKmPkr: Math.round(perKm * 10) / 10,
    baseBoardingPkr: PLATFORM_PRICING.baseBoardingPkr,
    totalDistanceKm,
    fullRouteFarePkr: fareFor(totalDistanceKm),
    points,
    segments,
    toDestination,
  };
}

/** Rider fare: board near pickup → alight near their destination on this corridor. */
export function estimateSeatFarePkr(input: {
  pickup: LatLng;
  dropoff: LatLng;
}): { distanceKm: number; farePkr: number; perKmPkr: number; petrolPkrPerLiter: number } {
  const distanceKm = haversineKm(input.pickup, input.dropoff) * ROAD_FACTOR;
  return {
    distanceKm,
    farePkr: farePkrForDistanceKm(distanceKm),
    perKmPkr: Math.round(platformPerKmPkr() * 10) / 10,
    petrolPkrPerLiter: PLATFORM_PRICING.petrolPkrPerLiter,
  };
}

function shortLabel(address: string) {
  return address.split(",")[0]?.trim() || address;
}

/** Suggested per-km seat charge from fuel economics (Captain can override). */
export function suggestCaptainPerKmPkr(
  vehicle?: VehicleFuelProfile | null,
): number {
  const raw = perKmPkrForVehicle(vehicle) * 2.2;
  return Math.max(8, Math.round(raw / 5) * 5);
}

/** Captain's corridor charge from OSRM / draft distance. */
export function estimateCaptainRouteChargePkr(input: {
  distanceMeters: number | null | undefined;
  perKmChargePkr: number;
  seatsAvailable?: number;
}): {
  distanceKm: number;
  perSeatPkr: number;
  fullTripPkr: number;
} | null {
  if (!input.distanceMeters || input.distanceMeters <= 0) return null;
  if (!input.perKmChargePkr || input.perKmChargePkr <= 0) return null;
  const distanceKm = Math.round((input.distanceMeters / 1000) * 10) / 10;
  const perSeatPkr = Math.round(distanceKm * input.perKmChargePkr);
  const seats = Math.max(1, input.seatsAvailable ?? 1);
  return {
    distanceKm,
    perSeatPkr,
    fullTripPkr: perSeatPkr * seats,
  };
}
