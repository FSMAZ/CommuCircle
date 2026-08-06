import { PrivacyPage } from "@/features/marketing/privacy-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Privacy Policy",
  description:
    "How CommuCircle handles personal information on our marketing site, clearly and carefully.",
  path: "/privacy",
  image: "/images/landing/morning-street.jpg",
});

export default function Page() {
  return <PrivacyPage />;
}
