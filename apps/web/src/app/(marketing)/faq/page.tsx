import { FaqPage } from "@/features/marketing/faq-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "FAQ",
  description:
    "Clear answers about CommuCircle, what we are, who can join, and how trust works before a seat is shared.",
  path: "/faq",
  image: "/images/landing/morning-street.jpg",
});

export default function Page() {
  return <FaqPage />;
}
