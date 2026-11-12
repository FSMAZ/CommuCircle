import { redirect } from "next/navigation";

import { getPublicLaunchState } from "@/config/launch";
import { routes } from "@/constants/routes";
import { PreLaunchWelcomePage } from "@/features/launch/pre-launch-welcome-page";

export default function Page() {
  const launch = getPublicLaunchState();
  if (launch.launched) {
    redirect(routes.signIn);
  }
  return <PreLaunchWelcomePage />;
}
