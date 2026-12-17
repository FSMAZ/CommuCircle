import { JsonLd } from "@/components/seo/json-ld";
import { ContactPage } from "@/features/marketing/contact-page";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Contact Us",
  description:
    "Get in touch with CommuCircle about carpooling, safety, partnerships for your office or campus, press or careers. Email hello@commucircle.com.",
  path: "/contact",
  image: "/images/landing/cc-pg-contact.jpg",
});

export default function Page() {
  return (
    <>
      <JsonLd data={[breadcrumbLd("Contact", "/contact")]} />
      <ContactPage />
    </>
  );
}
