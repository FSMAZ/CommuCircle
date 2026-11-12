/**
 * Product role labels — never surface "driver" / "rider" in UI.
 * Captain = has a registered car and can share seats.
 * Circler = looking for a seat (may later register a car → Captain).
 */
export const ROLE = {
  captain: {
    id: "captain" as const,
    label: "Captain",
    short: "Captain",
    blurb: "I have a car and share empty seats on my commute",
    status: "Sharing seats",
  },
  circler: {
    id: "circler" as const,
    label: "Circler",
    short: "Circler",
    blurb: "I need a seat with someone already headed my way",
    status: "Looking for a seat",
  },
} as const;

export type ProductRoleId = keyof typeof ROLE;

export function productRoleFromHasVehicle(
  hasVehicle: boolean | null | undefined,
): ProductRoleId {
  return hasVehicle === true ? "captain" : "circler";
}

export const PAYMENT_METHODS = [
  {
    id: "cash" as const,
    label: "Cash",
    hint: "Pay in person at pickup",
  },
  {
    id: "easypaisa" as const,
    label: "EasyPaisa",
    hint: "Send to wallet after the ride",
  },
  {
    id: "jazzcash" as const,
    label: "JazzCash",
    hint: "Send to wallet after the ride",
  },
] as const;

export type PaymentMethodId = (typeof PAYMENT_METHODS)[number]["id"];
