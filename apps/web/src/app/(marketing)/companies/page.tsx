import { CompaniesPage } from "@/features/marketing/companies-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Companies",
  description:
    "A workplace commute benefit people actually use, trusted shared rides among colleagues, not strangers.",
  path: "/companies",
  image: "/images/landing/morning-street.jpg",
});

export default function Page() {
  return <CompaniesPage />;
}
