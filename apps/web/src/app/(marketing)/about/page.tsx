import { AboutPage } from "@/features/marketing/about-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "About",
  description:
    "About CommuCircle — Pakistan’s trusted daily commute sharing circle for workplaces and campuses. Why we built calmer, verified shared journeys.",
  path: "/about",
  image: "/images/landing/morning-street.jpg",
});

export default function Page() {
  return <AboutPage />;
}
