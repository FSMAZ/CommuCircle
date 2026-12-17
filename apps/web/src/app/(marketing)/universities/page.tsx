import { JsonLd } from "@/components/seo/json-ld";
import { UniversitiesPage } from "@/features/marketing/universities-page";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Student Carpooling for Universities",
  description:
    "Students and staff share rides and walks to campus with classmates on the same road. Checked Captains, timetable-based matching, free to join.",
  path: "/universities",
  image: "/images/landing/cc-pg-uni.jpg",
});

export default function Page() {
  return (
    <>
      <JsonLd data={[breadcrumbLd("For universities", "/universities")]} />
      <UniversitiesPage />
    </>
  );
}
