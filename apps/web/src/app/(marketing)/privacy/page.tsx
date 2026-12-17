import { JsonLd } from "@/components/seo/json-ld";
import { PrivacyPage } from "@/features/marketing/privacy-page";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Privacy Policy",
  description:
    "What personal information CommuCircle collects, how it is used for matching and safety, who can see it, and how to access or delete your data.",
  path: "/privacy",
});

export default function Page() {
  return (
    <>
      <JsonLd data={[breadcrumbLd("Privacy Policy", "/privacy")]} />
      <PrivacyPage />
    </>
  );
}
