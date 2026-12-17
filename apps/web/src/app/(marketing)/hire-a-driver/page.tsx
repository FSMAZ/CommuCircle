import { JsonLd } from "@/components/seo/json-ld";
import { HireDriverPage } from "@/features/marketing/hire-driver-page";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Hire a Driver for Your Car in Karachi",
  description:
    "Hire a regular, checked driver for your own car and daily office route. Set the shift, pay and licence you need. Early access on CommuCircle.",
  path: "/hire-a-driver",
  image: "/images/landing/cc-pg-hire.jpg",
});

export default function Page() {
  return (
    <>
      <JsonLd data={[breadcrumbLd("Hire a driver", "/hire-a-driver")]} />
      <HireDriverPage />
    </>
  );
}
