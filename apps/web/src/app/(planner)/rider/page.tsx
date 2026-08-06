import { redirect } from "next/navigation";

import { routes } from "@/constants/routes";

/** Legacy path redirect after renaming /rider → /join. */
export default function Page() {
  redirect(routes.riderDashboard);
}
