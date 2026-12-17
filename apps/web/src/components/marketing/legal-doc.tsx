"use client";

import type { ReactNode } from "react";
import Link from "next/link";

import { SiteShell } from "@/components/marketing/site-shell";
import { routes } from "@/constants/routes";

export type LegalSection = { id: string; title: string; body: ReactNode };

const related = [
  { href: routes.terms, label: "Terms of Service" },
  { href: routes.privacy, label: "Privacy Policy" },
  { href: routes.guidelines, label: "Community Guidelines" },
  { href: routes.safety, label: "Safety & trust" },
];

/**
 * Long-form legal page: a quiet header, a sticky table of contents on
 * desktop, and numbered sections. Normal scrolling (no snap) on purpose.
 */
export function LegalDoc({
  eyebrow,
  title,
  summary,
  updated,
  sections,
  current,
}: {
  eyebrow: string;
  title: string;
  summary: ReactNode;
  updated: string;
  sections: LegalSection[];
  current: string;
}) {
  return (
    <SiteShell>
      <header className="relative overflow-hidden bg-[var(--cc-color-1)] text-white">
        <svg
          aria-hidden
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-24 w-full text-[var(--color-bg)] md:h-32"
        >
          <path
            fill="currentColor"
            d="M0 220c180-60 360-90 560-50s380 110 560 90 240-70 320-100v160H0z"
          />
        </svg>
        <div
          aria-hidden
          className="absolute -top-40 -right-32 size-[30rem] rounded-full bg-[radial-gradient(circle,rgba(112,185,75,0.35),transparent_65%)]"
        />
        <div className="relative mx-auto max-w-6xl px-5 pt-[calc(4rem+3.5rem+env(safe-area-inset-top))] pb-32 md:px-8 md:pt-[calc(4.5rem+4rem)] md:pb-40">
          <p className="text-[13px] font-semibold tracking-[0.14em] text-[var(--cc-color-2)] uppercase">
            {eyebrow}
          </p>
          <h1 className="mt-3 max-w-3xl font-[family-name:var(--font-display)] text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05] font-extrabold">
            {title}
          </h1>
          <div className="mt-5 max-w-2xl text-[16.5px] leading-relaxed text-white/80">
            {summary}
          </div>
          <p className="mt-6 text-[13px] text-white/60">
            Last updated: {updated}
          </p>
        </div>
      </header>

      <div className="bg-[var(--color-bg)]">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 pt-4 pb-24 md:px-8 lg:grid-cols-[15rem_1fr] lg:gap-16">
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <nav
              aria-label="On this page"
              className="rounded-[1.5rem] bg-[var(--color-bg-elevated)] p-5 ring-1 ring-[var(--color-border)]"
            >
              <p className="text-[12px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
                On this page
              </p>
              <ol className="mt-3 space-y-1.5 text-[14px]">
                {sections.map((s, i) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="flex gap-2 rounded-lg px-1 py-0.5 text-[var(--color-fg-secondary)] transition-colors hover:text-[var(--cc-color-3)]"
                    >
                      <span className="w-5 shrink-0 text-[var(--color-fg-muted)] tabular-nums">
                        {i + 1}.
                      </span>
                      {s.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
            <nav
              aria-label="Related policies"
              className="mt-4 hidden flex-col gap-1 px-2 text-[13.5px] lg:flex"
            >
              {related
                .filter((r) => r.href !== current)
                .map((r) => (
                  <Link
                    key={r.href}
                    href={r.href}
                    className="font-semibold text-[var(--cc-color-3)] hover:underline"
                  >
                    {r.label} →
                  </Link>
                ))}
            </nav>
          </aside>

          <article className="legal-prose max-w-3xl min-w-0">
            {sections.map((s, i) => (
              <section
                key={s.id}
                id={s.id}
                className="scroll-mt-28 border-b border-[var(--color-border)] py-8 first:pt-0 last:border-0"
              >
                <h2 className="font-[family-name:var(--font-display)] text-[24px] leading-tight font-extrabold text-[var(--cc-color-1)]">
                  <span className="mr-2 text-[var(--cc-color-2)]">
                    {i + 1}.
                  </span>
                  {s.title}
                </h2>
                <div className="mt-4 space-y-4 text-[16px] leading-[1.75] text-[var(--color-fg-secondary)] [&_a]:font-semibold [&_a]:text-[var(--cc-color-3)] [&_a]:underline-offset-4 hover:[&_a]:underline [&_b]:text-[var(--color-fg)] [&_h3]:mt-6 [&_h3]:font-[family-name:var(--font-display)] [&_h3]:text-[17px] [&_h3]:font-bold [&_h3]:text-[var(--color-fg)] [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
                  {s.body}
                </div>
              </section>
            ))}
          </article>
        </div>
      </div>
    </SiteShell>
  );
}

/** A highlighted box for the points that matter most. */
export function Callout({
  tone = "info",
  children,
}: {
  tone?: "info" | "warn";
  children: ReactNode;
}) {
  return (
    <div
      className={
        tone === "warn"
          ? "rounded-2xl border-l-4 border-[#b45309] bg-[#fdf4e7] px-5 py-4 text-[15px] text-[#5c3a0a]"
          : "rounded-2xl border-l-4 border-[var(--cc-color-3)] bg-[color-mix(in_srgb,var(--cc-color-3)_8%,transparent)] px-5 py-4 text-[15px] text-[var(--color-fg)]"
      }
    >
      {children}
    </div>
  );
}
