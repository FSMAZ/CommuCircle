import type { MeResponse } from "@/types/api";
import { routes } from "@/constants/routes";
import { isCaptainAccount } from "@/features/auth/captain-access";
import { isProductPreLaunch } from "@/hooks/use-launch-state";

/** Where authenticated users land after onboarding or when product is gated. */
export function pathAfterOnboardingComplete(me: MeResponse): string {
  if (isCaptainAccount(me)) {
    return routes.driverDashboard;
  }
  if (isProductPreLaunch(me.launch)) {
    return routes.preLaunchWelcome;
  }
  if (me.hasVehicle === true) {
    return routes.driverDashboard;
  }
  if (me.hasVehicle === false) {
    return routes.riderDashboard;
  }
  return routes.onboardingReady;
}
