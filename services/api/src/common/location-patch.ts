import type { Prisma } from "@prisma/client";

/** Approximate Pakistan bounding box for coordinate validation. */
export const PAKISTAN_BOUNDS = {
  minLat: 23.5,
  maxLat: 37.5,
  minLng: 60.5,
  maxLng: 77.5,
} as const;

export function isValidPakistanCoordinate(
  lat: unknown,
  lng: unknown,
): lat is number {
  if (typeof lat !== "number" || typeof lng !== "number") return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return (
    lat >= PAKISTAN_BOUNDS.minLat &&
    lat <= PAKISTAN_BOUNDS.maxLat &&
    lng >= PAKISTAN_BOUNDS.minLng &&
    lng <= PAKISTAN_BOUNDS.maxLng
  );
}

export function applyOptionalCoordinatePair(
  lat: unknown,
  lng: unknown,
): { lat: number; lng: number } | undefined {
  if (typeof lat !== "number" || typeof lng !== "number") return undefined;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
  if (!isValidPakistanCoordinate(lat, lng)) return undefined;
  return { lat, lng };
}

export type LocationFieldPatch = Pick<
  Prisma.ProfileUpdateInput,
  "homeArea" | "workArea" | "homeLat" | "homeLng" | "workLat" | "workLng"
>;

export function applyHomeLocationPatch(input: {
  homeArea?: string;
  homeLat?: number | null;
  homeLng?: number | null;
}): LocationFieldPatch {
  const patch: LocationFieldPatch = {};
  if (input.homeArea?.trim()) {
    patch.homeArea = input.homeArea.trim();
  }
  const coords = applyOptionalCoordinatePair(input.homeLat, input.homeLng);
  if (coords) {
    patch.homeLat = coords.lat;
    patch.homeLng = coords.lng;
  }
  return patch;
}

export function applyWorkLocationPatch(input: {
  workArea?: string;
  workLat?: number | null;
  workLng?: number | null;
}): LocationFieldPatch {
  const patch: LocationFieldPatch = {};
  if (input.workArea?.trim()) {
    patch.workArea = input.workArea.trim();
  }
  const coords = applyOptionalCoordinatePair(input.workLat, input.workLng);
  if (coords) {
    patch.workLat = coords.lat;
    patch.workLng = coords.lng;
  }
  return patch;
}

export function applyCommuteLocationPatch(input: {
  homeArea?: string;
  workArea?: string;
  homeLat?: number | null;
  homeLng?: number | null;
  workLat?: number | null;
  workLng?: number | null;
}): LocationFieldPatch {
  return {
    ...applyHomeLocationPatch(input),
    ...applyWorkLocationPatch(input),
  };
}
