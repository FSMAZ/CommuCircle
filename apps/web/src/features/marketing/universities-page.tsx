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

const needs = [
  {
    title: "Between dorm and lecture",
    body: "Short hops that still carry anxiety when the only options feel anonymous or unreliable.",
  },
  {
    title: "Internship corridors",
    body: "Students traveling to workplaces need belonging on both ends, campus identity and clear company context.",
  },
  {
    title: "Late finishes",
    body: "Evening labs and rehearsals shouldn’t end with a lonely walk to an uncertain ride.",
  },
] as const;

export function UniversitiesPage() {
  return (
    <SiteShell>
      <PageHero
        compact
        title="Campus mobility with a circle behind it."
        description="Help students and staff share daily routes with people who share your institution, so getting across campus or into the city feels human again."
        imageSrc="/images/landing/cc-trust-community.jpg"
        imageAlt="Young adults together in natural light"
        actions={
          <Button asChild size="lg">
            <Link href={routes.contact}>Start a campus conversation</Link>
          </Button>
        }
      />

      <Section className="bg-[var(--color-bg)]">
        <div className="grid items-center gap-[var(--space-10)] lg:grid-cols-2">
          <Reveal>
            <ImageReveal
              src="/images/landing/cc-dawn-journey.jpg"
              alt="Open road suggesting student travel corridors"
            />
          </Reveal>
          <RevealText>
            <SectionHeading
              eyebrow="For universities"
              title="Belonging should travel with your students."
              description="CommuCircle ties rides to verified campus membership. It’s not an open marketplace parked outside the gate, it’s your community, extended to the road."
            />
          </RevealText>
        </div>
      </Section>

      <Section className="bg-[var(--color-bg-muted)]">
        <RevealText>
          <SectionHeading
            eyebrow="Moments that matter"
            title="Where a trusted seat changes the day."
          />
        </RevealText>
        <ul className="grid gap-[var(--space-8)] md:grid-cols-3">
          {needs.map((item, i) => (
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

      <Section className="bg-[var(--color-bg)]" narrow>
        <RevealText>
          <SectionHeading
            eyebrow="Partnership"
            title="Opened with student affairs, safety, and care."
            description="We work with campuses to define membership, routes, stops, and support paths, so students feel protected by design, not by luck."
          />
        </RevealText>
        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          {[
            { title: "Campus routes", body: "Dorm to lecture hall, gate to internship, city corridors students already use." },
            { title: "Shared stops", body: "Pick-up points near hostels, gates, and transit hubs on the way." },
            { title: "Class schedules", body: "Match around timetables so rides align with real campus life." },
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
        title="Bring CommuCircle to your campus."
        description="Whether you’re in student life, transportation, or leadership, we’d love to listen first."
        primary={{ href: routes.contact, label: "Contact us" }}
        secondary={{ href: routes.safety, label: "Safety approach" }}
      />
    </SiteShell>
  );
}
