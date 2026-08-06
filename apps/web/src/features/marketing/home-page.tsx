"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";

import { AnimatedStat } from "@/components/marketing/animated-stat";
import { CtaBand } from "@/components/marketing/cta-band";
import { FaqList } from "@/components/marketing/faq-list";
import { ImageReveal } from "@/components/marketing/image-reveal";
import { PremiumHomeBanner } from "@/components/marketing/premium-home-banner";
import { Reveal, RevealText } from "@/components/marketing/reveal";
import { Section, SectionHeading } from "@/components/marketing/section";
import { SiteShell } from "@/components/marketing/site-shell";
import { routes } from "@/constants/routes";
import { homeCopy } from "@/features/marketing/content/home";
import { siteConfig } from "@/config/site";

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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }}
      />
    </>
  );
}

function TimelineStep({
  step,
  title,
  body,
  index,
}: {
  step: string;
  title: string;
  body: string;
  index: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.li
      className="relative flex flex-col gap-[var(--space-3)] border-t border-[var(--color-brand)] pt-[var(--space-5)]"
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{
        duration: 0.55,
        delay: index * 0.1,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <span className="font-[family-name:var(--font-mono)] text-[length:var(--text-sm)] font-[number:var(--font-weight-medium)] text-[var(--color-brand)]">
        {step}
      </span>
      <h3 className="font-[family-name:var(--font-display)] text-[length:var(--text-xl)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
        {title}
      </h3>
      <p className="text-[length:var(--text-md)] leading-[var(--leading-md)] text-[var(--color-fg-secondary)] md:text-[length:var(--text-lg)] md:leading-[var(--leading-lg)]">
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

      <Section id="problem" className="bg-[var(--color-bg)]">
        <RevealText>
          <SectionHeading
            eyebrow={homeCopy.problem.eyebrow}
            title={homeCopy.problem.title}
            description={homeCopy.problem.description}
          />
        </RevealText>
        <ul className="grid gap-[var(--space-8)] border-t border-[var(--color-border)] pt-[var(--space-10)] md:grid-cols-3">
          {homeCopy.problem.points.map((item, i) => (
            <Reveal key={item.title} delay={i * 0.08}>
              <li className="flex flex-col gap-[var(--space-3)]">
                <h3 className="text-[length:var(--text-lg)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)] md:text-[length:var(--text-xl)]">
                  {item.title}
                </h3>
                <p className="text-[length:var(--text-md)] leading-[var(--leading-md)] text-[var(--color-fg-secondary)] md:text-[length:var(--text-lg)] md:leading-[var(--leading-lg)]">
                  {item.body}
                </p>
              </li>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section id="solution" shade="soft">
        <div className="grid items-center gap-[var(--space-10)] lg:grid-cols-2 lg:gap-[var(--space-16)]">
          <div>
            <RevealText>
              <SectionHeading
                eyebrow={homeCopy.solution.eyebrow}
                title={homeCopy.solution.title}
                description={homeCopy.solution.description}
              />
            </RevealText>
            <Reveal delay={0.1}>
              <p className="border-l-2 border-[var(--color-accent)] pl-[var(--space-4)] font-[family-name:var(--font-display)] text-[length:var(--text-xl)] leading-[var(--leading-xl)] text-[var(--color-fg)]">
                {homeCopy.solution.pull}
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.12}>
            <ImageReveal
              src="/images/landing/morning-street.jpg"
              alt="Quiet city street in soft morning light"
            />
          </Reveal>
        </div>
      </Section>

      <Section id="how-it-works" className="bg-[var(--color-bg)]">
        <RevealText>
          <SectionHeading
            eyebrow="How mornings change"
            title="Three calm steps. No rush. No roulette."
            description="From your circle to a shared seat, without surrendering your sense of safety."
          />
        </RevealText>
        <ol className="grid gap-[var(--space-8)] md:grid-cols-3 md:gap-[var(--space-8)]">
          {homeCopy.steps.map((step, index) => (
            <TimelineStep key={step.step} index={index} {...step} />
          ))}
        </ol>
      </Section>

      <Section id="trust" className="bg-[var(--color-bg)]">
        <div className="grid gap-[var(--space-12)] lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
          <div>
            <RevealText>
              <SectionHeading
                eyebrow={homeCopy.trust.eyebrow}
                title={homeCopy.trust.title}
                description={homeCopy.trust.description}
              />
            </RevealText>
            <ul className="grid gap-[var(--space-6)] sm:grid-cols-2">
              {homeCopy.trust.points.map((point, i) => (
                <Reveal key={point.title} delay={i * 0.05}>
                  <li className="group flex flex-col gap-[var(--space-2)] rounded-[var(--radius-md)] p-[var(--space-3)] transition-[var(--transition-colors)] hover:bg-[var(--color-bg-muted)]">
                    <h3 className="text-[length:var(--text-lg)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
                      {point.title}
                    </h3>
                    <p className="text-[length:var(--text-md)] leading-[var(--leading-md)] text-[var(--color-fg-secondary)]">
                      {point.body}
                    </p>
                  </li>
                </Reveal>
              ))}
            </ul>
            <Reveal delay={0.15}>
              <div className="mt-[var(--space-8)]">
                <Button asChild variant="outline" size="lg">
                  <Link href={routes.safety}>Read our safety approach</Link>
                </Button>
              </div>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <ImageReveal
              src="/images/landing/trust-circle.jpg"
              alt="People gathered outdoors in natural light"
              className="aspect-[3/4] md:aspect-square lg:aspect-[3/4]"
            />
          </Reveal>
        </div>
      </Section>

      <Section shade="warm">
        <RevealText>
          <SectionHeading
            eyebrow="What we measure first"
            title="Numbers that keep people in mind."
            description="Not vanity metrics. Reminders of why sharing a commute should feel human."
          />
        </RevealText>
        <div className="grid gap-[var(--space-10)] border-t border-[var(--color-border)] pt-[var(--space-10)] sm:grid-cols-3">
          {homeCopy.stats.map((stat) => (
            <AnimatedStat key={stat.label} {...stat} />
          ))}
        </div>
      </Section>

      <Section id="circles" className="bg-[var(--color-bg)]">
        <RevealText>
          <SectionHeading
            eyebrow="Who it’s for"
            title="Built around the places you already belong."
          />
        </RevealText>
        <ul className="grid gap-[var(--space-8)] md:grid-cols-2">
          {homeCopy.audiences.map((item, i) => (
            <Reveal key={item.title} delay={i * 0.08}>
              <li>
                <Link
                  href={item.href}
                  className="group flex h-full flex-col gap-[var(--space-4)] border-t border-[var(--color-border)] pt-[var(--space-6)] transition-[var(--transition-colors)] hover:border-[var(--color-brand)]"
                >
                  <h3 className="font-[family-name:var(--font-display)] text-[length:var(--text-xl)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)] group-hover:text-[var(--color-brand)]">
                    {item.title}
                  </h3>
                  <p className="flex-1 text-[length:var(--text-md)] leading-[var(--leading-md)] text-[var(--color-fg-secondary)] md:text-[length:var(--text-lg)] md:leading-[var(--leading-lg)]">
                    {item.body}
                  </p>
                  <span className="text-[length:var(--text-sm)] font-[number:var(--font-weight-medium)] text-[var(--color-brand)]">
                    {item.label} →
                  </span>
                </Link>
              </li>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section shade="deep">
        <RevealText>
          <SectionHeading
            eyebrow="Early voices"
            title="What it feels like when trust arrives first."
            description="Placeholder stories from early circles, real voices will take their place as membership opens."
          />
        </RevealText>
        <ul className="grid gap-[var(--space-10)] md:grid-cols-3">
          {homeCopy.voices.map((item, i) => (
            <Reveal key={item.name} delay={i * 0.07}>
              <li className="flex flex-col gap-[var(--space-5)]">
                <blockquote className="font-[family-name:var(--font-display)] text-[length:var(--text-lg)] leading-[var(--leading-lg)] text-[var(--color-fg)] md:text-[length:var(--text-xl)] md:leading-[var(--leading-xl)]">
                  <p>&ldquo;{item.quote}&rdquo;</p>
                </blockquote>
                <footer>
                  <cite className="not-italic text-[length:var(--text-sm)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
                    {item.name}
                  </cite>
                  <p className="text-[length:var(--text-sm)] text-[var(--color-fg-muted)]">
                    {item.role}
                  </p>
                </footer>
              </li>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section id="faq" className="bg-[var(--color-bg)]" narrow>
        <RevealText>
          <SectionHeading
            eyebrow="Questions"
            title="Clear answers. No theater."
          />
        </RevealText>
        <FaqList items={homeCopy.faqs} />
        <Reveal delay={0.1}>
          <p className="mt-[var(--space-8)] text-[length:var(--text-md)] text-[var(--color-fg-secondary)]">
            Want the full list?{" "}
            <Link
              href={routes.faq}
              className="font-[number:var(--font-weight-medium)] text-[var(--color-brand)] underline-offset-4 hover:underline"
            >
              Visit the FAQ
            </Link>
          </p>
        </Reveal>
      </Section>

      <CtaBand
        title="Ready when your circle is."
        description="Tell us about your workplace or campus. We’ll open carefully, with trust ahead of scale."
        primary={{ href: routes.contact, label: "Start a conversation" }}
        secondary={{ href: routes.about, label: "Learn who we are" }}
      />
    </SiteShell>
  );
}
