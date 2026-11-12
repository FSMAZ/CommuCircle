"use client";

import { Button } from "@commucircle/ui";
import Link from "next/link";

import { CtaBand } from "@/components/marketing/cta-band";
import { ImageReveal } from "@/components/marketing/image-reveal";
import { PageHero } from "@/components/marketing/page-hero";
import { Reveal, RevealText } from "@/components/marketing/reveal";
import { Section, SectionHeading } from "@/components/marketing/section";
import { SiteShell } from "@/components/marketing/site-shell";
import { routes } from "@/constants/routes";

const layers = [
  {
    title: "Identity that belongs somewhere",
    body: "You enter through a company or university circle. That doorway is the first safety feature, membership with meaning.",
  },
  {
    title: "Routes with memory",
    body: "Daily patterns create recognition. The more familiar the rhythm, the less the trip feels like a leap.",
  },
  {
    title: "Clarity before commitment",
    body: "See who you’re meeting, where you’re headed, and what the circle expects, without countdown pressure.",
  },
  {
    title: "Accountability that lasts",
    body: "Feedback and reporting matter because the people in your circle don’t disappear after one ride.",
  },
  {
    title: "Human support posture",
    body: "When something feels wrong, the product should make it easy to step back, report, and be heard, not trapped.",
  },
  {
    title: "Design that lowers anxiety",
    body: "Calm language. Generous space. No gamified urgency. Safety is emotional as much as procedural.",
  },
] as const;

export function SafetyPage() {
  return (
    <SiteShell>
      <PageHero
        compact
        title="Safety is how the morning feels, not a footnote."
        description="We treat trust as infrastructure. Before a seat is shared, you should already feel oriented, informed, and respected."
        imageSrc="/images/landing/cc-dawn-journey.jpg"
        imageAlt="Open road at dawn suggesting calm travel"
        actions={
          <Button asChild size="lg">
            <Link href={routes.contact}>Ask a safety question</Link>
          </Button>
        }
      />

      <Section className="bg-[var(--color-bg)]" narrow>
        <RevealText>
          <SectionHeading
            eyebrow="Our stance"
            title="Reduce fear. Then invite the ride."
            description="Most platforms ask for trust after you’ve already committed. We reverse that order. Belonging and clarity come first, the commute follows."
          />
        </RevealText>
      </Section>

      <Section className="bg-[var(--color-bg-muted)]">
        <RevealText>
          <SectionHeading
            eyebrow="Layers of care"
            title="Six ways we protect the circle."
          />
        </RevealText>
        <ol className="grid gap-[var(--space-6)] md:grid-cols-2">
          {layers.map((item, i) => (
            <Reveal key={item.title} delay={(i % 2) * 0.06}>
              <li className="flex gap-[var(--space-4)] rounded-[var(--radius-md)] border border-transparent p-[var(--space-4)] transition-[var(--transition-colors)] hover:border-[var(--color-border)] hover:bg-[var(--color-bg-elevated)]">
                <span className="font-[family-name:var(--font-mono)] text-[length:var(--text-sm)] text-[var(--color-brand)]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="flex flex-col gap-[var(--space-2)]">
                  <h3 className="text-[length:var(--text-lg)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
                    {item.title}
                  </h3>
                  <p className="text-[length:var(--text-md)] leading-[var(--leading-md)] text-[var(--color-fg-secondary)] md:text-[length:var(--text-lg)] md:leading-[var(--leading-lg)]">
                    {item.body}
                  </p>
                </div>
              </li>
            </Reveal>
          ))}
        </ol>
      </Section>

      <Section className="bg-[var(--color-bg)]">
        <div className="grid items-center gap-[var(--space-10)] lg:grid-cols-2">
          <Reveal>
            <ImageReveal
              src="/images/landing/cc-captain-drive.jpg"
              alt="Vehicle on a familiar daily route"
            />
          </Reveal>
          <RevealText>
            <SectionHeading
              eyebrow="Routes & stops"
              title="Familiar corridors, not random rides."
              description="Every shared journey starts with a route you already know. Stops sit on that path. Your weekly schedule keeps matching grounded in the rhythm you already live."
            />
          </RevealText>
        </div>
      </Section>

      <Section className="bg-[var(--color-bg)]" narrow>
        <RevealText>
          <SectionHeading
            eyebrow="Honest limits"
            title="No platform can promise perfect safety."
            description="We won’t. What we can promise is design that removes stranger anonymity, slows down reckless urgency, and gives your institution a real role in who shares the road."
          />
        </RevealText>
        <Reveal>
          <Button asChild variant="outline" size="lg">
            <Link href={routes.faq}>Read common questions</Link>
          </Button>
        </Reveal>
      </Section>

      <CtaBand
        title="Bring a safer commute to your circle."
        description="Companies and universities can open membership with standards that match their community."
        primary={{ href: routes.companies, label: "For companies" }}
        secondary={{ href: routes.universities, label: "For universities" }}
      />
    </SiteShell>
  );
}
