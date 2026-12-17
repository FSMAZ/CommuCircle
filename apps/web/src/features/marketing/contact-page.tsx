"use client";

import { ArrowUpRight, Handshake, Mail, ShieldAlert } from "lucide-react";
import Link from "next/link";

import { Card } from "@/components/marketing/blocks";
import { BannerFacts, PageBanner } from "@/components/marketing/page-banner";
import { Reveal } from "@/components/marketing/reveal";
import {
  Eyebrow,
  Heading,
  Lead,
  Screen,
  Wrap,
} from "@/components/marketing/screen";
import { SectionScroller } from "@/components/marketing/section-scroller";
import { SiteShell } from "@/components/marketing/site-shell";
import { routes } from "@/constants/routes";
import { ContactForm } from "@/features/marketing/contact-form";

function WriteToUs() {
  return (
    <Screen id="write" className="bg-[var(--color-bg-muted)]">
      <Wrap className="grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <Reveal>
          <Eyebrow>Write to us</Eyebrow>
          <Heading>
            Tell us a little, and we&apos;ll take it from there.
          </Heading>
          <Lead>
            Where you live, where you&apos;re headed, or what your office needs.
            Write it the way you&apos;d say it. A person on the team reads it
            and writes back, usually within two working days.
          </Lead>
          <ul className="short:mt-5 mt-7 space-y-3 text-[15px] text-[var(--color-fg-secondary)]">
            <li>
              <span className="font-semibold text-[var(--color-fg)]">
                Before you write:
              </span>{" "}
              most questions about matching, Captains and costs are answered in
              the{" "}
              <Link
                href={routes.faq}
                className="font-semibold text-[var(--cc-color-3)] underline-offset-4 hover:underline"
              >
                FAQ
              </Link>
              .
            </li>
            <li>
              <span className="font-semibold text-[var(--color-fg)]">
                Looking for work?
              </span>{" "}
              Open roles are on the{" "}
              <Link
                href={routes.careers}
                className="font-semibold text-[var(--cc-color-3)] underline-offset-4 hover:underline"
              >
                careers page
              </Link>
              .
            </li>
          </ul>
        </Reveal>
        <Reveal delay={0.08}>
          <Card className="short:p-5 md:p-7">
            <ContactForm />
          </Card>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

function Elsewhere() {
  return (
    <Screen id="elsewhere" className="bg-[var(--color-bg)]">
      <Wrap className="grid items-center gap-10 lg:grid-cols-[1fr_1fr] lg:gap-16">
        <Reveal>
          <Eyebrow>Other ways to reach us</Eyebrow>
          <Heading>
            Email works best. We&apos;re a small team, and we read it all.
          </Heading>
        </Reveal>
        <Reveal delay={0.08} className="grid gap-3">
          {[
            {
              href: "mailto:hello@commucircle.com",
              title: "hello@commucircle.com",
              body: "Questions, partnerships, press and anything else.",
            },
            {
              href: "mailto:privacy@commucircle.com",
              title: "privacy@commucircle.com",
              body: "Your data: access, correction or deletion requests.",
            },
            {
              href: "mailto:hello@commucircle.com?subject=Safety",
              title: "Safety concerns",
              body: "Email us with “Safety” in the subject. In an emergency, call 15 or 1122 first.",
            },
          ].map((c) => (
            <a
              key={c.title}
              href={c.href}
              className="group flex items-center justify-between gap-4 rounded-[1.5rem] bg-[var(--color-bg-elevated)] px-6 py-5 ring-1 ring-[var(--color-border)] transition-transform hover:-translate-y-0.5"
            >
              <span>
                <span className="block font-[family-name:var(--font-display)] text-[17px] font-bold text-[var(--cc-color-1)]">
                  {c.title}
                </span>
                <span className="mt-0.5 block text-[14px] text-[var(--color-fg-secondary)]">
                  {c.body}
                </span>
              </span>
              <ArrowUpRight className="size-5 shrink-0 text-[var(--cc-color-3)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          ))}
        </Reveal>
      </Wrap>
    </Screen>
  );
}

export function ContactPage() {
  return (
    <SiteShell>
      <SectionScroller />
      <div data-snap-page>
        <PageBanner
          title="Contact us"
          lead="A question, an idea for your office, or something that didn't feel right. Write to us and a real person will answer."
          image="/images/landing/cc-pg-contact.jpg"
          imageAlt="A woman on a phone call at her desk with her laptop open"
          imageClassName="object-[60%_35%]"
          curve="dip"
        >
          <BannerFacts
            items={[
              {
                icon: Mail,
                title: "General questions",
                body: "hello@commucircle.com, or the form below.",
                href: "#write",
              },
              {
                icon: Handshake,
                title: "Offices & campuses",
                body: "Open CommuCircle to your people as a group.",
                href: "#write",
              },
              {
                icon: ShieldAlert,
                title: "Safety",
                body: "Emergencies: 15 or 1122 first. Then tell us.",
                href: "#elsewhere",
              },
            ]}
          />
        </PageBanner>
        <WriteToUs />
        <Elsewhere />
      </div>
    </SiteShell>
  );
}
