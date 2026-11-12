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

const pillars = [
  {
    title: "Guardian, not gambler",
    body: "We protect the morning before we monetize the seat. If a choice makes someone feel smaller or shakier, it doesn’t ship.",
  },
  {
    title: "Belonging before booking",
    body: "A commute is intimate. You deserve to know the room you’re entering, a company floor, a campus gate, before you share a cabin.",
  },
  {
    title: "Quiet craft",
    body: "Premium isn’t loud. It’s the absence of friction, the warmth of clear language, and the dignity of never rushing your trust.",
  },
] as const;

export function AboutPage() {
  return (
    <SiteShell>
      <PageHero
        compact
        title="We built the circle we wished existed on the road."
        description="CommuCircle began with a simple ache: too many empty seats, too much solitude, and too little trust between people who already share a workplace or campus."
        imageSrc="/images/landing/cc-morning-commute.jpg"
        imageAlt="Soft morning light on a quiet street"
        actions={
          <Button asChild size="lg">
            <Link href={routes.contact}>Talk with our team</Link>
          </Button>
        }
      />

      <Section className="bg-[var(--color-bg)]" narrow>
        <RevealText>
          <SectionHeading
            eyebrow="Our story"
            title="Human mornings, designed with care."
            description="We’re not trying to win a marketplace race. We’re trying to restore something ordinary and precious: arriving with people you can place in your life."
          />
        </RevealText>
        <Reveal>
          <div className="flex flex-col gap-[var(--space-5)] text-[length:var(--text-lg)] leading-[var(--leading-lg)] text-[var(--color-fg-secondary)]">
            <p>
              Every day, colleagues leave the same buildings within minutes of
              each other, and still drive alone. Students cross the same
              corridors, then disappear into separate cars. The road is shared.
              The risk feels private.
            </p>
            <p>
              CommuCircle exists to close that gap with warmth and rigor. Join
              through the institution you already trust. Match on the rhythm you
              already keep. Travel with accountability that doesn’t vanish when
              the trip ends.
            </p>
            <p className="border-l-2 border-[var(--color-brand)] pl-[var(--space-4)] font-[family-name:var(--font-display)] text-[length:var(--text-xl)] text-[var(--color-fg)]">
              Arrive together, safely, calmly, as humans.
            </p>
          </div>
        </Reveal>
      </Section>

      <Section className="bg-[var(--color-bg-muted)]">
        <RevealText>
          <SectionHeading
            eyebrow="How it fits together"
            title="Routes, stops, and your weekly rhythm."
            description="CommuCircle is built around the commute you already live. Not a one-time trip, but a corridor you travel again and again."
          />
        </RevealText>
        <ul className="grid gap-[var(--space-8)] md:grid-cols-3">
          {[
            {
              title: "Your route",
              body: "The path from home to work, campus, or anywhere in between. Captains publish it. Circlers search along it.",
            },
            {
              title: "Stops along the way",
              body: "Pick-up and drop-off points on that corridor. Circlers join near a stop that already sits on the Captain's path.",
            },
            {
              title: "Weekly schedule",
              body: "The days and departure times you travel. Matching stays close to real habits, not random one-offs.",
            },
          ].map((item, i) => (
            <Reveal key={item.title} delay={i * 0.08}>
              <li className="flex flex-col gap-[var(--space-3)] border-t border-[var(--color-brand)] pt-[var(--space-5)]">
                <h3 className="font-[family-name:var(--font-display)] text-[length:var(--text-xl)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
                  {item.title}
                </h3>
                <p className="text-[length:var(--text-md)] leading-[var(--leading-md)] text-[var(--color-fg-secondary)]">
                  {item.body}
                </p>
              </li>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section className="bg-[var(--color-bg)]">
        <RevealText>
          <SectionHeading
            eyebrow="What we believe"
            title="Three promises we won’t negotiate."
          />
        </RevealText>
        <ul className="grid gap-[var(--space-8)] md:grid-cols-3">
          {pillars.map((item, i) => (
            <Reveal key={item.title} delay={i * 0.08}>
              <li className="flex flex-col gap-[var(--space-3)] border-t border-[var(--color-border)] pt-[var(--space-5)]">
                <h3 className="font-[family-name:var(--font-display)] text-[length:var(--text-xl)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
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

      <Section className="bg-[var(--color-bg)]">
        <div className="grid items-center gap-[var(--space-10)] lg:grid-cols-2">
          <Reveal>
            <ImageReveal
              src="/images/landing/cc-trust-community.jpg"
              alt="People together in natural outdoor light"
            />
          </Reveal>
          <Reveal delay={0.1}>
            <SectionHeading
              eyebrow="The team behind the calm"
              title="Product people who obsess over how trust feels."
              description="We design for the pause before you accept a ride, the breath where confidence either grows or disappears. That moment is our craft."
            />
            <Button asChild variant="outline" size="lg">
              <Link href={routes.safety}>See how safety is designed</Link>
            </Button>
          </Reveal>
        </div>
      </Section>

      <CtaBand
        title="If this feels like your kind of morning, say hello."
        description="We’re opening circles with companies and universities who care about how people arrive."
        primary={{ href: routes.contact, label: "Contact CommuCircle" }}
        secondary={{ href: routes.companies, label: "For workplaces" }}
      />
    </SiteShell>
  );
}
