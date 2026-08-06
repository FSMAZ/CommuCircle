import { ContactPage } from "@/features/marketing/contact-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Contact",
  description:
    "Talk to the CommuCircle team about opening a workplace or campus circle, real humans, no ticket theater.",
  path: "/contact",
});

export default function Page() {
  return <ContactPage />;
}
