import { JsonLd } from "@/components/seo/json-ld";
import { SafetyPage } from "@/features/marketing/safety-page";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Safety & Trust: How We Check Captains",
  description:
    "How CommuCircle checks every Captain (CNIC, car, plate and photos), what you should check before a ride, how to report a member, and emergency numbers.",
  path: "/safety",
  image: "/images/landing/cc-pg-safety.jpg",
});

export default function Page() {
  return (
    <>
      <JsonLd data={[breadcrumbLd("Safety & trust", "/safety")]} />
      <SafetyPage />
    </>
  );
}
