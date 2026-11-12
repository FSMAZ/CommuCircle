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

const outcomes = [
  {
    title: "A benefit people feel on Monday",
    body: "Not another forgotten perk. A calmer arrival that colleagues mention because it changed their week.",
  },
  {
    title: "Fewer lonely cars at the gate",
    body: "Fill empty seats with people who already share your badge, and your parking pressure.",
  },
  {
    title: "Culture you can point to",
    body: "Show that belonging extends past the lobby: into the roads people take to reach each other.",
  },
] as const;

export function CompaniesPage() {
  return (
    <SiteShell>
      <PageHero
        compact
        title="A commute benefit worthy of your people."
        description="Give employees a trusted way to share daily routes, with colleagues, not strangers, and a workplace circle that stands behind the trip."
        imageSrc="/images/landing/cc-morning-commute.jpg"
        imageAlt="City street in morning light for workplace commute"
        actions={
          <Button asChild size="lg">
            <Link href={routes.contact}>Discuss your workplace circle</Link>
          </Button>
        }
      />

      <Section className="bg-[var(--color-bg)]">
        <div className="grid items-center gap-[var(--space-10)] lg:grid-cols-2">
          <RevealText>
            <SectionHeading
              eyebrow="For people teams & leaders"
              title="Help your team arrive as humans, not traffic."
              description="CommuCircle organizes around your organization. Membership is meaningful. Routes are familiar. Trust isn’t improvised at the curb."
            />
          </RevealText>
          <Reveal>
            <ImageReveal
              src="/images/landing/cc-trust-community.jpg"
              alt="Colleagues together outdoors"
            />
          </Reveal>
        </div>
      </Section>

      <Section className="bg-[var(--color-bg-muted)]">
        <RevealText>
          <SectionHeading
            eyebrow="What changes"
            title="Outcomes leaders can stand behind."
          />
        </RevealText>
        <ul className="grid gap-[var(--space-8)] md:grid-cols-3">
          {outcomes.map((item, i) => (
            <Reveal key={item.title} delay={i * 0.08}>
              <li className="flex flex-col gap-[var(--space-3)] border-t border-[var(--color-brand)] pt-[var(--space-5)]">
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

      <Section className="bg-[var(--color-bg)]" narrow>
        <RevealText>
          <SectionHeading
            eyebrow="How engagement starts"
            title="We open with care, not a blast email."
            description="We will learn your sites, shifts, and commute corridors. Then we help you invite the right first circle, so early rides feel natural, not experimental."
          />
        </RevealText>
        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          {[
            { title: "Route", body: "Define the corridors your teams already travel." },
            { title: "Stops", body: "Mark where colleagues can join along the way." },
            { title: "Schedule", body: "Set the days and times that match real shifts." },
          ].map((item, i) => (
            <Reveal key={item.title} delay={i * 0.06}>
              <div className="border-t border-[var(--color-border)] pt-4">
                <h3 className="font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
                  {item.title}
                </h3>
                <p className="mt-2 text-[length:var(--text-md)] text-[var(--color-fg-secondary)]">
                  {item.body}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      <CtaBand
        title="Ready to give your people a safer shared ride?"
        description="Tell us about your campuses, offices, and commute corridors. We’ll respond like partners, not a sales script."
        primary={{ href: routes.contact, label: "Talk to us" }}
        secondary={{ href: routes.safety, label: "Review safety" }}
      />
    </SiteShell>
  );
}
