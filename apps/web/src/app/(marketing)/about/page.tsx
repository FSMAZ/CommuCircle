import { AboutPage } from "@/features/marketing/about-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "About",
  description:
    "The story behind CommuCircle, a trusted circle for people who already share a workplace, campus, and daily road.",
  path: "/about",
  image: "/images/landing/morning-street.jpg",
});

export default function Page() {
  return <AboutPage />;
}
