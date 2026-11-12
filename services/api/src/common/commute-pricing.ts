/**
 * Offline fallback seat math. Prefer PricingService / fare-formula for offers.
 * Keep numeric fallbacks in sync with apps/web/src/lib/commute-pricing.ts.
 * Not a live pump feed.
 */

export const PLATFORM_PRICING = {
  petrolPkrPerLiter: 268.68,
  kmPerLiter: 11,
  seatFuelShare: 0.5,
  baseBoardingPkr: 35,
  minFarePkr: 50,
  maxFarePkr: 2500,
  roundToPkr: 5,
} as const;

const ROAD_FACTOR = 1.25;

export type LatLng = { lat: number; lng: number };

function haversineKm(a: LatLng, b: LatLng) {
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

export function platformPerKmPkr(cfg = PLATFORM_PRICING) {
  return (cfg.petrolPkrPerLiter / cfg.kmPerLiter) * cfg.seatFuelShare;
}

export function farePkrForDistanceKm(
  distanceKm: number,
  cfg = PLATFORM_PRICING,
) {
  const km = Math.max(0, distanceKm);
  const raw = cfg.baseBoardingPkr + km * platformPerKmPkr(cfg);
  const rounded = Math.round(raw / cfg.roundToPkr) * cfg.roundToPkr;
  return Math.min(cfg.maxFarePkr, Math.max(cfg.minFarePkr, rounded));
}

export function estimateSeatFarePkr(input: {
  pickup: LatLng;
  dropoff: LatLng;
}) {
  const distanceKm = haversineKm(input.pickup, input.dropoff) * ROAD_FACTOR;
  return {
    distanceKm: Math.round(distanceKm * 10) / 10,
    farePkr: farePkrForDistanceKm(distanceKm),
    perKmPkr: Math.round(platformPerKmPkr() * 10) / 10,
    petrolPkrPerLiter: PLATFORM_PRICING.petrolPkrPerLiter,
    baseBoardingPkr: PLATFORM_PRICING.baseBoardingPkr,
  };
}
