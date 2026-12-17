"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { ClosingBand } from "@/components/marketing/blocks";
import { FaqList } from "@/components/marketing/faq-list";
import { PageBanner } from "@/components/marketing/page-banner";
import { Reveal } from "@/components/marketing/reveal";
import { Eyebrow, Heading, Screen, Wrap } from "@/components/marketing/screen";
import { SectionScroller } from "@/components/marketing/section-scroller";
import { SiteShell } from "@/components/marketing/site-shell";
import { routes } from "@/constants/routes";
import { faqGroups } from "@/features/marketing/content/faq";

function TopicNav() {
  return (
    <nav
      aria-label="FAQ topics"
      className="rounded-[1.75rem] bg-[var(--color-bg-elevated)] p-3 shadow-[0_30px_60px_-30px_rgba(2,88,51,0.5)] ring-1 ring-[var(--color-border)]"
    >
      <ul className="grid gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap">
        {faqGroups.map((g, i) => (
          <li key={g.id} className="lg:flex-1">
            <a
              href={`#${g.id}`}
              className="group flex h-full items-center justify-between gap-3 rounded-2xl bg-[var(--color-bg-muted)] px-4 py-3.5 transition-colors hover:bg-[var(--cc-color-1)] hover:text-white"
            >
              <span>
                <span className="block text-[11.5px] font-semibold text-[var(--cc-color-3)] group-hover:text-[var(--cc-color-2)]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="block text-[14.5px] leading-tight font-semibold">
                  {g.title}
                </span>
              </span>
              <ArrowRight className="size-4 shrink-0 opacity-50 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function FaqPage() {
  return (
    <SiteShell>
      <SectionScroller />
      <div data-snap-page>
        <PageBanner
          title="Questions, answered"
          lead="Straight answers about matching, costs, safety and your data. If yours isn't here, write to us."
          image="/images/landing/cc-pg-faq.jpg"
          imageAlt="Three friends smiling outdoors under a clear blue sky"
          imageClassName="object-[50%_78%]"
          curve="rise"
        >
          <TopicNav />
        </PageBanner>

        {faqGroups.map((g, i) => (
          <Screen
            key={g.id}
            id={g.id}
            className={
              i % 2 === 0
                ? "bg-[var(--color-bg-muted)]"
                : "bg-[var(--color-bg)]"
            }
          >
            <Wrap className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
              <Reveal>
                <Eyebrow>{String(i + 1).padStart(2, "0")} · FAQ</Eyebrow>
                <Heading>{g.title}</Heading>
                <p className="mt-4 max-w-sm text-[16.5px] leading-relaxed text-[var(--color-fg-secondary)]">
                  {g.blurb}
                </p>
                {i === faqGroups.length - 1 ? (
                  <Link
                    href={routes.contact}
                    className="mt-6 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[var(--cc-color-3)] hover:underline"
                  >
                    Still stuck? Ask us
                    <ArrowRight className="size-4" />
                  </Link>
                ) : null}
              </Reveal>
              <Reveal delay={0.06}>
                <FaqList items={g.items} />
              </Reveal>
            </Wrap>
          </Screen>
        ))}

        <ClosingBand
          eyebrow="Didn't find it?"
          title="Ask us. A person on the team will answer."
          body="Usually within two working days, often sooner."
          primary={{ href: routes.contact, label: "Contact us" }}
          secondary={{ href: routes.signUp, label: "Create free account" }}
        />
      </div>
    </SiteShell>
  );
}
