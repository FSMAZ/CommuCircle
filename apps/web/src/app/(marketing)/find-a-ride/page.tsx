import { JsonLd } from "@/components/seo/json-ld";
import { FindRidePage } from "@/features/marketing/find-ride-page";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Find a ride",
  description:
    "Find people who already drive past your street at the time you leave. Add your route, see who's on it, and ask for a seat.",
  path: "/find-a-ride",
  image: "/images/landing/cc-find-woman.jpg",
});

export default function Page() {
  return (
    <>
      <JsonLd data={[breadcrumbLd("Find a ride", "/find-a-ride")]} />
      <FindRidePage />
    </>
  );
}
