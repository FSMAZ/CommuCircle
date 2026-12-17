import { JsonLd } from "@/components/seo/json-ld";
import { HowItWorksPage } from "@/features/marketing/how-it-works-page";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "How it works",
  description:
    "Add the road you already take, see who drives past you, agree on timings, and share the ride. How CommuCircle works for Captains and Circlers.",
  path: "/how-it-works",
  image: "/images/landing/cc-how-car.jpg",
});

export default function Page() {
  return (
    <>
      <JsonLd data={[breadcrumbLd("How it works", "/how-it-works")]} />
      <HowItWorksPage />
    </>
  );
}
