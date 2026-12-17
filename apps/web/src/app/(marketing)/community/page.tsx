import { JsonLd } from "@/components/seo/json-ld";
import { CommunityPage } from "@/features/marketing/community-page";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Community: Commute with Your Office, Campus and Neighbours",
  description:
    "CommuCircle matches you with people from your own office, campus and neighbourhood who travel your road. See how our community rides together.",
  path: "/community",
  image: "/images/landing/cc-pg-community.jpg",
});

export default function Page() {
  return (
    <>
      <JsonLd data={[breadcrumbLd("Community", "/community")]} />
      <CommunityPage />
    </>
  );
}
