import { JsonLd } from "@/components/seo/json-ld";
import { WalkingPartnerPage } from "@/features/marketing/walking-partner-page";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Walking partner",
  description:
    "Walk the last stretch of your commute with someone from your area: from the bus stop or the gate, in the morning and on the way home. Coming soon.",
  path: "/walking-partner",
  image: "/images/landing/cc-walk-path.jpg",
});

export default function Page() {
  return (
    <>
      <JsonLd data={[breadcrumbLd("Walking partner", "/walking-partner")]} />
      <WalkingPartnerPage />
    </>
  );
}
