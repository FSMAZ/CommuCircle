import { TermsPage } from "@/features/marketing/terms-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Terms of Service",
  description:
    "Terms for using the CommuCircle marketing website and contacting our team.",
  path: "/terms",
});

export default function Page() {
  return <TermsPage />;
}
