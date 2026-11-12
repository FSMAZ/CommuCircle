"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";

import { FaqList } from "@/components/marketing/faq-list";
import { ImageReveal } from "@/components/marketing/image-reveal";
import { PremiumHomeBanner } from "@/components/marketing/premium-home-banner";
import { Reveal, RevealText } from "@/components/marketing/reveal";
import { RouteNetworkDemo } from "@/components/marketing/route-network-demo";
import { Section, SectionHeading } from "@/components/marketing/section";
import { SiteShell } from "@/components/marketing/site-shell";
import { routes } from "@/constants/routes";
import { homeCopy } from "@/features/marketing/content/home";
import { siteConfig } from "@/config/site";
import { jsonLdScript } from "@/lib/json-ld";

const ease = [0.22, 1, 0.36, 1] as const;

function JsonLd() {
  const org = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
    slogan: siteConfig.tagline,
  };
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: homeCopy.faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(org) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }}
      />
    </>
  );
}

function StepItem({
  index,
  title,
  body,
}: {
  index: number;
  title: string;
  body: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.li
      className="group relative border-t border-[var(--color-border)] pt-8"
      initial={reduce ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8% 0px" }}
      transition={{ duration: 0.55, delay: index * 0.08, ease }}
    >
      <span className="font-[family-name:var(--font-mono)] text-[length:var(--text-sm)] text-[var(--color-brand)]">
        {String(index + 1).padStart(2, "0")}
      </span>
      <h3 className="mt-3 font-[family-name:var(--font-display)] text-[length:var(--text-xl)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
        {title}
      </h3>
      <p className="mt-3 max-w-md text-[length:var(--text-md)] leading-[var(--leading-lg)] text-[var(--color-fg-secondary)]">
        {body}
      </p>
    </motion.li>
  );
}

export function HomePage() {
  return (
    <SiteShell>
      <JsonLd />
      <PremiumHomeBanner />

      <Section id="human-connection">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <RevealText>
              <p className="text-[length:var(--text-sm)] font-[number:var(--font-weight-semibold)] uppercase tracking-[0.14em] text-[var(--color-brand)]">
                {homeCopy.humanConnection.eyebrow}
              </p>
              <h2 className="mt-4 font-[family-name:var(--font-display)] text-[length:var(--text-3xl)] font-[number:var(--font-weight-semibold)] leading-[var(--leading-3xl)] tracking-tight text-[var(--color-fg)] md:text-[length:var(--text-4xl)]">
                {homeCopy.humanConnection.title}
              </h2>
            </RevealText>
            <div className="mt-6 flex flex-col gap-5">
              {homeCopy.humanConnection.paragraphs.map((paragraph, i) => (
                <Reveal key={paragraph.slice(0, 24)} delay={i * 0.06}>
                  <p className="text-[length:var(--text-lg)] leading-[var(--leading-xl)] text-[var(--color-fg-secondary)]">
                    {paragraph}
                  </p>
                </Reveal>
              ))}
            </div>
          </div>
          <Reveal delay={0.1}>
            <ImageReveal
              src={homeCopy.humanConnection.image}
              alt={homeCopy.humanConnection.imageAlt}
            />
          </Reveal>
        </div>
      </Section>

      <Section id="how-it-works" shade="soft">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-start lg:gap-16">
          <div>
            <RevealText>
              <SectionHeading
                eyebrow={homeCopy.howItWorks.eyebrow}
                title={homeCopy.howItWorks.title}
              />
            </RevealText>
            <ol className="grid gap-8 sm:grid-cols-2">
              {homeCopy.howItWorks.steps.map((step, index) => (
                <StepItem key={step.title} index={index} {...step} />
              ))}
            </ol>
          </div>
          <Reveal delay={0.12}>
            <ImageReveal
              src={homeCopy.howItWorks.image}
              alt={homeCopy.howItWorks.imageAlt}
              className="aspect-[4/5] lg:sticky lg:top-28"
            />
          </Reveal>
        </div>
      </Section>

      <RouteNetworkDemo />

      <Section id="roles">
        <RevealText>
          <SectionHeading
            eyebrow={homeCopy.roles.eyebrow}
            title={homeCopy.roles.title}
          />
        </RevealText>
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          {(
            [
              homeCopy.roles.captain,
              homeCopy.roles.circler,
            ] as const
          ).map((role, i) => (
            <Reveal key={role.label} delay={i * 0.08}>
              <article className="flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-[var(--color-border)] bg-[var(--color-bg-elevated)]">
                <ImageReveal
                  src={role.image}
                  alt={role.imageAlt}
                  className="aspect-[16/10] rounded-none shadow-none ring-0"
                />
                <div className="flex flex-1 flex-col border-t-2 border-[var(--color-brand)] p-6 md:p-8">
                  <p className="text-[length:var(--text-xs)] font-[number:var(--font-weight-semibold)] uppercase tracking-[0.16em] text-[var(--color-brand)]">
                    {role.label}
                  </p>
                  <h3 className="mt-3 font-[family-name:var(--font-display)] text-[length:var(--text-2xl)] font-[number:var(--font-weight-semibold)] leading-tight text-[var(--color-fg)]">
                    {role.title}
                  </h3>
                  <p className="mt-4 flex-1 text-[length:var(--text-md)] leading-[var(--leading-lg)] text-[var(--color-fg-secondary)]">
                    {role.body}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section id="trust" shade="warm">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <RevealText>
              <SectionHeading
                eyebrow={homeCopy.trust.eyebrow}
                title={homeCopy.trust.title}
                description={homeCopy.trust.description}
              />
            </RevealText>
            <ul className="grid gap-6 sm:grid-cols-2">
              {homeCopy.trust.points.map((point, i) => (
                <Reveal key={point.title} delay={i * 0.05}>
                  <li className="border-t border-[var(--color-border)] pt-5">
                    <h3 className="text-[length:var(--text-lg)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
                      {point.title}
                    </h3>
                    <p className="mt-2 text-[length:var(--text-md)] leading-[var(--leading-md)] text-[var(--color-fg-secondary)]">
                      {point.body}
                    </p>
                  </li>
                </Reveal>
              ))}
            </ul>
            <Reveal delay={0.12}>
              <div className="mt-8">
                <Button asChild variant="outline" size="lg">
                  <Link href={routes.safety}>Our safety approach</Link>
                </Button>
              </div>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <ImageReveal
              src={homeCopy.trust.image}
              alt={homeCopy.trust.imageAlt}
            />
          </Reveal>
        </div>
      </Section>

      <Section id="communities">
        <div className="max-w-3xl">
          <RevealText>
            <SectionHeading
              eyebrow={homeCopy.community.eyebrow}
              title={homeCopy.community.title}
            />
          </RevealText>
          <div className="flex flex-col gap-6">
            {homeCopy.community.paragraphs.map((paragraph, i) => (
              <Reveal key={paragraph.slice(0, 24)} delay={i * 0.06}>
                <p className="text-[length:var(--text-lg)] leading-[var(--leading-xl)] text-[var(--color-fg-secondary)]">
                  {paragraph}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
        <ul className="mt-12 grid gap-8 border-t border-[var(--color-border)] pt-10 md:grid-cols-2">
          {homeCopy.community.links.map((item, i) => (
            <Reveal key={item.href} delay={i * 0.08}>
              <li>
                <Link
                  href={item.href}
                  className="group flex flex-col gap-2 transition-[var(--transition-colors)]"
                >
                  <h3 className="font-[family-name:var(--font-display)] text-[length:var(--text-xl)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)] group-hover:text-[var(--color-brand)]">
                    {item.title}
                  </h3>
                  <p className="text-[length:var(--text-md)] text-[var(--color-fg-secondary)]">
                    {item.body}
                  </p>
                  <span className="text-[length:var(--text-sm)] font-[number:var(--font-weight-medium)] text-[var(--color-brand)]">
                    Learn more
                  </span>
                </Link>
              </li>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section id="join" shade="deep" className="border-y border-[var(--color-border)]">
        <Reveal>
          <div className="flex flex-col items-start gap-6 md:max-w-2xl">
            <p className="text-[length:var(--text-sm)] font-[number:var(--font-weight-semibold)] uppercase tracking-[0.14em] text-[var(--color-brand)]">
              {homeCopy.join.eyebrow}
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-[length:var(--text-3xl)] font-[number:var(--font-weight-semibold)] leading-tight text-[var(--color-fg)] md:text-[length:var(--text-4xl)]">
              {homeCopy.join.title}
            </h2>
            <p className="text-[length:var(--text-lg)] leading-[var(--leading-xl)] text-[var(--color-fg-secondary)]">
              {homeCopy.join.body}
            </p>
            <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href={routes.signUp}>{homeCopy.join.primaryCta}</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
                <Link href={routes.signIn}>{homeCopy.join.secondaryCta}</Link>
              </Button>
            </div>
          </div>
        </Reveal>
      </Section>

      <Section id="faq" narrow className="border-t border-[var(--color-border)]">
        <RevealText>
          <SectionHeading eyebrow="Questions" title="Before you join." />
        </RevealText>
        <FaqList items={homeCopy.faqs} />
        <Reveal delay={0.1}>
          <p className="mt-8 text-[length:var(--text-md)] text-[var(--color-fg-secondary)]">
            More answers on the{" "}
            <Link
              href={routes.faq}
              className="font-[number:var(--font-weight-medium)] text-[var(--color-brand)] underline-offset-4 hover:underline"
            >
              FAQ page
            </Link>
            .
          </p>
        </Reveal>
      </Section>
    </SiteShell>
  );
}
