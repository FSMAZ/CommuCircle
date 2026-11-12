/**
 * Commute route owner role — Captain (driver) vs Circler (rider).
 * Stored server-side on CommuteRoute; never trusted from the client.
 */
export const ROUTE_OWNER_ROLES = ["DRIVER", "RIDER"] as const;

export type RouteOwnerRole = (typeof ROUTE_OWNER_ROLES)[number];

export function isRouteOwnerRole(value: string): value is RouteOwnerRole {
  return (ROUTE_OWNER_ROLES as readonly string[]).includes(value);
}

/** UI labels (Captain / Circler) while storage stays DRIVER / RIDER. */
export function routeOwnerRoleLabel(role: RouteOwnerRole): string {
  return role === "DRIVER" ? "Captain" : "Circler";
}
