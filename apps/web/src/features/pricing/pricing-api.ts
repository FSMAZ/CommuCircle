import { apiRequest } from "@/services/api/client";

export type FuelPrice = {
  fuelKind: "petrol" | "diesel" | "cng" | "electric";
  pricePkr: number;
  unit: string;
  source: string;
  effectiveAt: string;
  verifiedAt: string;
  stale: boolean;
  live: boolean;
};

export type FareOptionView = {
  code: string;
  label: string;
  farePkr: number;
  deltaFromBalancedPkr: number | null;
  driverNetPkr?: number;
  platformFeePkr?: number;
  earningsPerHourPkr?: number | null;
  operatingCostPkr?: number;
};

export type FareEstimate = {
  id: string;
  distanceQuality: "road" | "approximate" | string;
  traffic: "unavailable";
  eligible: boolean;
  warnings: string[];
  fuel: FuelPrice;
  vehicle: { code: string; label: string };
  passenger: {
    tripKm: number;
    tripMinutes: number;
    pickupKm: number;
    pickupMinutes: number;
    tripChargePkr: number;
    pickupAdjustmentPkr: number;
    demandAdjustmentPkr: number;
    demandApplied: boolean;
    tollsPkr: number;
    options: FareOptionView[];
    warnings: string[];
  };
  driver: {
    operatingCostPkr: number;
    pickupCompensationPkr: number;
    pickupBand: string | null;
    options: FareOptionView[];
  } | null;
};

export type FareOffer = {
  id: string;
  status: "pending" | "accepted" | "rejected" | "expired" | "cancelled";
  role: "driver" | "rider";
  strategy: string | null;
  custom: boolean;
  farePkr: number;
  locked: boolean;
  estimate: boolean;
  expiresAt: string;
  tripKm: number | null;
  tripMinutes: number | null;
  pickupKm: number | null;
  pickupMinutes: number | null;
  vehicleCode: string | null;
  distanceQuality: string | null;
  tollsPkr: number | null;
  driver: { netPkr: number; platformFeePkr: number } | null;
};

export function listFuelPrices() {
  return apiRequest<{ items: FuelPrice[] }>("/v1/me/pricing/fuel-prices");
}

export function estimateFare(body: {
  vehicleCode: string;
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  driverLocation?: { lat: number; lng: number };
  tollsPkr?: number;
}) {
  // Callers often pass full places; the API only accepts bare coordinates.
  const point = (p: { lat: number; lng: number }) => ({
    lat: p.lat,
    lng: p.lng,
  });
  return apiRequest<FareEstimate>("/v1/me/pricing/estimate", {
    method: "POST",
    body: {
      vehicleCode: body.vehicleCode,
      origin: point(body.origin),
      destination: point(body.destination),
      ...(body.driverLocation
        ? { driverLocation: point(body.driverLocation) }
        : {}),
      ...(body.tollsPkr !== undefined ? { tollsPkr: body.tollsPkr } : {}),
    },
  });
}

export function submitFareOffer(body: {
  calculationId: string;
  routeId: string;
  idempotencyKey: string;
  strategy?: "competitive" | "balanced" | "fair" | "priority" | "premium";
  customPkr?: number;
  acknowledged?: boolean;
}) {
  return apiRequest<FareOffer>("/v1/me/pricing/offers", {
    method: "POST",
    body,
  });
}

export function listFareOffers() {
  return apiRequest<{ items: FareOffer[] }>("/v1/me/pricing/offers");
}

export function acceptFareOffer(id: string) {
  return apiRequest<FareOffer>(`/v1/me/pricing/offers/${id}/accept`, {
    method: "POST",
  });
}

export function rejectFareOffer(id: string) {
  return apiRequest<FareOffer>(`/v1/me/pricing/offers/${id}/reject`, {
    method: "POST",
  });
}
