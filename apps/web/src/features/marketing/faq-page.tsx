"use client";

import { CtaBand } from "@/components/marketing/cta-band";
import { FaqList } from "@/components/marketing/faq-list";
import { PageHero } from "@/components/marketing/page-hero";
import { RevealText } from "@/components/marketing/reveal";
import { Section, SectionHeading } from "@/components/marketing/section";
import { SiteShell } from "@/components/marketing/site-shell";
import { routes } from "@/constants/routes";
import { faqPageItems } from "@/features/marketing/content/faq";
import { siteConfig } from "@/config/site";
import { jsonLdScript } from "@/lib/json-ld";

function FaqJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqPageItems.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLdScript(data) }}
    />
  );
}

export function FaqPage() {
  return (
    <SiteShell>
      <FaqJsonLd />
      <PageHero
        compact
        title="Questions, answered without the spin."
        description={`Straight language about ${siteConfig.name}, what we are, what we aren’t, and how trust works here.`}
        imageSrc="/images/landing/cc-morning-commute.jpg"
        imageAlt="Calm street scene for thoughtful reading"
      />

      <Section className="bg-[var(--color-bg)]" narrow>
        <RevealText>
          <SectionHeading
            eyebrow="FAQ"
            title="Everything you can ask before you trust a seat."
          />
        </RevealText>
        <FaqList items={faqPageItems} />
      </Section>

      <CtaBand
        title="Still wondering something?"
        description="Write to us. Real people read every note."
        primary={{ href: routes.contact, label: "Contact us" }}
        secondary={{ href: routes.safety, label: "Safety details" }}
      />
    </SiteShell>
  );
}
