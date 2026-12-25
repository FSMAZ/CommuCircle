import { JsonLd } from "@/components/seo/json-ld";
import { DeleteAccountPage } from "@/features/marketing/delete-account-page";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Delete Your Account",
  description:
    "Ask for your CommuCircle account and personal data to be deleted, from the app or from this page. See what is deleted and what may be kept.",
  path: "/delete-account",
});

export default function Page() {
  return (
    <>
      <JsonLd data={[breadcrumbLd("Delete your account", "/delete-account")]} />
      <DeleteAccountPage />
    </>
  );
}
