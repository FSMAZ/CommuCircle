/**
 * Who a rider is allowed to see while looking for a commute partner.
 * This is not a live-location broadcast. Hex matching still happens first.
 */
export type PartnerMode = "all" | "car" | "bike" | "rickshaw" | "walk";

export type PartnerCategory = "car" | "bike" | "rickshaw" | "walk" | "other";

const CAR_TYPES = new Set(["sedan", "hatchback", "suv", "van", "car"]);
const BIKE_TYPES = new Set(["bike", "motorcycle"]);
const RICKSHAW_TYPES = new Set(["rickshaw", "auto", "qingqi"]);

export function partnerCategory(
  vehicleType: string | null | undefined,
): PartnerCategory {
  const type = (vehicleType ?? "").trim().toLowerCase();
  if (!type || type === "pedestrian" || type === "walk" || type === "walking") {
    return type ? "walk" : "other";
  }
  if (BIKE_TYPES.has(type)) return "bike";
  if (RICKSHAW_TYPES.has(type)) return "rickshaw";
  if (CAR_TYPES.has(type)) return "car";
  return "other";
}

/**
 * All shows registered vehicles (car, bike, rickshaw, and an untyped vehicle).
 * A specific filter shows only that vehicle. Walk shows a person, never a vehicle.
 */
export function partnerVisible(
  mode: PartnerMode,
  vehicleType: string | null | undefined,
): boolean {
  const category = partnerCategory(vehicleType);
  if (mode === "walk") return category === "walk";
  if (category === "walk") return false;
  if (mode === "all") return true;
  return category === mode;
}

export function partnerEmptyHint(mode: PartnerMode): string {
  if (mode === "walk") {
    return "Walking partners show only when you search on foot. Cars, bikes, and rickshaws stay hidden.";
  }
  if (mode === "all") {
    return "No cars, bikes, or rickshaws in your hexes yet. You only see partners whose route passes the same areas as yours.";
  }
  const label =
    mode === "car" ? "cars" : mode === "bike" ? "bikes" : "rickshaws";
  return `No ${label} in your hexes yet. Switch to All to see every vehicle on this corridor.`;
}
