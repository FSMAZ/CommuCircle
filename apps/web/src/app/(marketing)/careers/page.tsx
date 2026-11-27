import { CareersPage } from "@/features/careers/careers-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Careers",
  description:
    "Build your career with CommuCircle. Explore open positions and apply to join our technology-driven team.",
  path: "/careers",
});

export default function Page() {
  return <CareersPage />;
}
