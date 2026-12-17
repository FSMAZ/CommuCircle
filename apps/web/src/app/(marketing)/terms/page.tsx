import { JsonLd } from "@/components/seo/json-ld";
import { TermsPage } from "@/features/marketing/terms-page";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Terms of Service",
  description:
    "The terms for using CommuCircle's carpooling, walking partner and hire-a-driver services, including member responsibilities, risks and liability.",
  path: "/terms",
});

export default function Page() {
  return (
    <>
      <JsonLd data={[breadcrumbLd("Terms of Service", "/terms")]} />
      <TermsPage />
    </>
  );
}
