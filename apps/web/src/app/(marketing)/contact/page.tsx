import { ContactPage } from "@/features/marketing/contact-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Contact",
  description:
    "Contact CommuCircle — ask about workplace or campus circles in Karachi and across Pakistan. Real humans, quick replies, no ticket theater.",
  path: "/contact",
});

export default function Page() {
  return <ContactPage />;
}
