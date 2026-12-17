import { JsonLd } from "@/components/seo/json-ld";
import { GuidelinesPage } from "@/features/marketing/guidelines-page";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Community Guidelines",
  description:
    "The standards every CommuCircle member follows: real profiles, respect, safe and lawful driving, fair cost sharing, and how to report a problem.",
  path: "/community-guidelines",
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={[breadcrumbLd("Community Guidelines", "/community-guidelines")]}
      />
      <GuidelinesPage />
    </>
  );
}
