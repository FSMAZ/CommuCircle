import { UniversitiesPage } from "@/features/marketing/universities-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Universities",
  description:
    "Campus mobility with a circle behind it, help students and staff share routes with verified institutional membership.",
  path: "/universities",
  image: "/images/landing/trust-circle.jpg",
});

export default function Page() {
  return <UniversitiesPage />;
}
