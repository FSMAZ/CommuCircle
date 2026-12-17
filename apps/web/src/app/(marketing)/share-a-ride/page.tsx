import { JsonLd } from "@/components/seo/json-ld";
import { ShareRidePage } from "@/features/marketing/share-ride-page";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Share a ride",
  description:
    "Drive to work anyway? Offer your empty seats to people on your road, choose who rides with you, and split what the drive costs.",
  path: "/share-a-ride",
  image: "/images/landing/cc-share-driver.jpg",
});

export default function Page() {
  return (
    <>
      <JsonLd data={[breadcrumbLd("Share a ride", "/share-a-ride")]} />
      <ShareRidePage />
    </>
  );
}
