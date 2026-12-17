import { JsonLd } from "@/components/seo/json-ld";
import { AboutPage } from "@/features/marketing/about-page";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "About",
  description:
    "Why CommuCircle exists: people on the same road, at the same time, sharing one car instead of four. Built in Pakistan, for Pakistani commutes.",
  path: "/about",
  image: "/images/landing/cc-about-karachi.jpg",
});

export default function Page() {
  return (
    <>
      <JsonLd data={[breadcrumbLd("About", "/about")]} />
      <AboutPage />
    </>
  );
}
