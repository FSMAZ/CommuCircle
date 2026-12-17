import { JsonLd } from "@/components/seo/json-ld";
import { FaqPage } from "@/features/marketing/faq-page";
import { faqGroups } from "@/features/marketing/content/faq";
import { breadcrumbLd, faqLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "FAQ: Carpooling, Costs and Safety",
  description:
    "Answers about CommuCircle: how matching works, Captains and Circlers, sharing costs, Captain checks, walking partners, hiring a driver and your data.",
  path: "/faq",
  image: "/images/landing/cc-pg-faq.jpg",
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd("FAQ", "/faq"),
          faqLd(faqGroups.flatMap((g) => g.items)),
        ]}
      />
      <FaqPage />
    </>
  );
}
