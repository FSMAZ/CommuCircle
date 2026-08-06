/**
 * Platform-fixed seat fare from petrol cost.
 * Not negotiable per driver — update PETROL_PKR_PER_LITER when OGRA changes.
 */

export const PLATFORM_PRICING = {
  /** Pakistan petrol (motor spirit), PKR / litre — platform reference. */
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
): number {
  const km = Math.max(0, distanceKm);
  const raw = cfg.baseBoardingPkr + km * platformPerKmPkr(cfg);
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
}): RouteFareTable | null {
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
      farePkr: farePkrForDistanceKm(distanceKm),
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
      farePkr: farePkrForDistanceKm(distanceKm),
    };
  });

  return {
    petrolPkrPerLiter: PLATFORM_PRICING.petrolPkrPerLiter,
    perKmPkr: Math.round(platformPerKmPkr() * 10) / 10,
    baseBoardingPkr: PLATFORM_PRICING.baseBoardingPkr,
    totalDistanceKm,
    fullRouteFarePkr: farePkrForDistanceKm(totalDistanceKm),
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
