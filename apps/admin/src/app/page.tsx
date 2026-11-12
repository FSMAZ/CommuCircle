import { redirect } from "next/navigation";

/** Legacy subdomain — canonical admin lives on the main web app. */
export default function AdminLegacyRedirectPage() {
  redirect("https://commucircle.com/admin");
}
