import type { MeResponse } from "@/types/api";

/** Admin launch preview or registered Captain. */
export function isCaptainAccount(me: MeResponse): boolean {
  if (me.role === "admin" && me.launch?.launched) return true;
  return me.hasVehicle === true;
}

/** Captain app surfaces (dashboard, route builder). */
export function canAccessCaptainApp(me: MeResponse): boolean {
  if (me.role === "admin" && me.launch?.launched) return true;
  return me.hasVehicle === true && Boolean(me.driverSetupCompleted);
}
