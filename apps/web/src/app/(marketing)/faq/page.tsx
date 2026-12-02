import { FaqPage } from "@/features/marketing/faq-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "FAQ",
  description:
    "CommuCircle FAQ — who can join, how Captains and Circlers share seats, safety, pricing basics, and how trust works before a ride.",
  path: "/faq",
  image: "/images/landing/morning-street.jpg",
});

export default function Page() {
  return <FaqPage />;
}
