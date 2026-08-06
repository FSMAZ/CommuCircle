import { redirect } from "next/navigation";

import { routes } from "@/constants/routes";

/** Legacy path redirect. */
export default function Page() {
  redirect(routes.onboardingDriver);
}
