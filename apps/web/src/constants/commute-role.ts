import { ROLE } from "@/constants/roles";

/** Stored commute role — maps to profile.hasVehicle on the API. */
export type CommuteRole = "DRIVER" | "RIDER";

export const COMMUTE_ROLE = {
  DRIVER: {
    id: "DRIVER" as const,
    hasVehicle: true as const,
    label: ROLE.captain.label,
    blurb: ROLE.captain.blurb,
  },
  RIDER: {
    id: "RIDER" as const,
    hasVehicle: false as const,
    label: ROLE.circler.label,
    blurb: ROLE.circler.blurb,
  },
} as const;

export function hasVehicleFromCommuteRole(
  role: CommuteRole | null | undefined,
): boolean | null {
  if (role === "DRIVER") return true;
  if (role === "RIDER") return false;
  return null;
}

export function commuteRoleFromHasVehicle(
  hasVehicle: boolean | null | undefined,
): CommuteRole | null {
  if (hasVehicle === true) return "DRIVER";
  if (hasVehicle === false) return "RIDER";
  return null;
}
