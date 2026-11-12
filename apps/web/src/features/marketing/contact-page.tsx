"use client";

import { PageHero } from "@/components/marketing/page-hero";
import { Reveal, RevealText } from "@/components/marketing/reveal";
import { Section, SectionHeading } from "@/components/marketing/section";
import { SiteShell } from "@/components/marketing/site-shell";
import { ContactForm } from "@/features/marketing/contact-form";

export function ContactPage() {
  return (
    <SiteShell>
      <PageHero
        compact
        title="Tell us about your circle."
        description="Whether you lead a workplace, a campus, or you’re simply curious, write like you’re talking to a neighbor. We read every message."
        imageSrc="/images/landing/cc-dawn-journey.jpg"
        imageAlt="Dawn road inviting a conversation about commute"
      />

      <Section className="bg-[var(--color-bg)]">
        <div className="grid gap-[var(--space-12)] lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <RevealText>
              <SectionHeading
                eyebrow="Contact"
                title="A human reply. No ticket theater."
                description="Share a little context, your city, your institution, what morning feels like for your people. We’ll take it from there."
              />
            </RevealText>
            <Reveal delay={0.08}>
              <ul className="flex flex-col gap-[var(--space-4)] text-[length:var(--text-md)] text-[var(--color-fg-secondary)]">
                <li>
                  <span className="font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
                    Email
                  </span>
                  <br />
                  hello@commucircle.com
                </li>
                <li>
                  <span className="font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
                    Response
                  </span>
                  <br />
                  Usually within two business days
                </li>
                <li>
                  <span className="font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
                    Getting started
                  </span>
                  <br />
                  Sign up free, set your route and weekly schedule, and explore matches on your dashboard.
                </li>
              </ul>
            </Reveal>
          </div>
          <ContactForm />
        </div>
      </Section>
    </SiteShell>
  );
}
