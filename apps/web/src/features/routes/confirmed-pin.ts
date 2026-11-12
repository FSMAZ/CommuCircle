import type { PlacePoint } from "@/features/routes/types";

/**
 * Words describing a gate stay on a pin the member already confirmed.
 * The coordinates are copied, never nudged.
 */
export function noteOnConfirmedPin(
  pin: { lat: number; lng: number; address: string },
  landmark: string,
  radiusMeters: number,
): PlacePoint {
  const note = landmark.trim();
  return {
    address: note ? `${note}, ${pin.address}` : pin.address,
    lat: pin.lat,
    lng: pin.lng,
    placeId: null,
    radiusMeters,
    arrivalTime: null,
    note: note || null,
  };
}
