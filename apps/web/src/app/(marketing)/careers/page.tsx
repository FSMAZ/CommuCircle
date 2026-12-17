import { JsonLd } from "@/components/seo/json-ld";
import { CareersPage } from "@/features/careers/careers-page";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Careers at CommuCircle",
  description:
    "Join the small team fixing the daily commute in Pakistan. See open roles at CommuCircle and apply online.",
  path: "/careers",
  image: "/images/landing/cc-pg-careers.jpg",
});

export default function Page() {
  return (
    <>
      <JsonLd data={[breadcrumbLd("Careers", "/careers")]} />
      <CareersPage />
    </>
  );
}
