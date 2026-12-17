import { JsonLd } from "@/components/seo/json-ld";
import { CompaniesPage } from "@/features/marketing/companies-page";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Employee Carpooling for Companies",
  description:
    "Help your team commute together. CommuCircle matches colleagues on the same road and shift, with checked Captains, fewer cars and calmer arrivals.",
  path: "/companies",
  image: "/images/landing/cc-pg-companies.jpg",
});

export default function Page() {
  return (
    <>
      <JsonLd data={[breadcrumbLd("For companies", "/companies")]} />
      <CompaniesPage />
    </>
  );
}
