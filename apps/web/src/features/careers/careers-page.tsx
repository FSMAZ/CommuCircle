"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Globe2, Sparkles, Users } from "lucide-react";

import { BannerFacts, PageBanner } from "@/components/marketing/page-banner";
import { Reveal, RevealText } from "@/components/marketing/reveal";
import { Section, SectionHeading } from "@/components/marketing/section";
import { SectionScroller } from "@/components/marketing/section-scroller";
import { SiteShell } from "@/components/marketing/site-shell";
import { routes } from "@/constants/routes";
import { jobMetaPills, listCareersJobs } from "@/features/careers/api";
import type { JobListing } from "@/features/careers/types";
import { ApiError } from "@/services/api/client";

const WHY = [
  {
    icon: Globe2,
    title: "Work from where you work best",
    copy: "Clear goals and flexible hours, not time in a chair.",
  },
  {
    icon: Sparkles,
    title: "You ship, people use it",
    copy: "What you build is in someone's commute the same month.",
  },
  {
    icon: Users,
    title: "A small, kind team",
    copy: "We care about craft and curiosity, and we're easy to work with.",
  },
] as const;

export function CareersPage() {
  const [jobs, setJobs] = useState<JobListing[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listCareersJobs()
      .then((res) => {
        if (!cancelled) setJobs(res.jobs);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Couldn’t load open positions right now.",
          );
          setJobs([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SiteShell>
      <SectionScroller />
      <div data-snap-page>
        <PageBanner
          title="Careers"
          lead="Help fix the daily commute for people who've put up with it for too long. Small team, real product, work you can see on the road."
          image="/images/landing/cc-pg-careers.jpg"
          imageAlt="Office buildings and a busy road in Karachi"
          imageClassName="object-[50%_55%]"
          curve="dip"
        >
          <BannerFacts
            items={WHY.slice(0, 3).map((w) => ({
              icon: w.icon,
              title: w.title,
              body: w.copy,
            }))}
          />
        </PageBanner>
      </div>

      <Section id="open-positions" className="bg-[var(--color-bg-muted)]">
        <RevealText>
          <SectionHeading
            eyebrow="Open positions"
            title="Roles we're hiring for."
            description="Every open role is listed here. You can read the details without an account; you only sign in when you apply."
          />
        </RevealText>

        <div className="mt-[var(--space-10)] flex flex-col gap-4">
          {error ? (
            <p className="text-[14px] text-[var(--color-danger)]" role="alert">
              {error}
            </p>
          ) : null}

          {jobs === null ? (
            <p className="text-[14px] text-[var(--color-fg-muted)]">
              Loading open positions…
            </p>
          ) : jobs.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-[color-mix(in_srgb,var(--color-fg)_16%,transparent)] px-6 py-12 text-center">
              <p className="text-[18px] font-semibold text-[var(--color-fg)]">
                Nothing open right now
              </p>
              <p className="mx-auto mt-2 max-w-md text-[14px] leading-relaxed text-[var(--color-fg-secondary)]">
                We aren&apos;t hiring right now. New roles appear here first, so
                check back, or tell us what you do at hello@commucircle.com.
              </p>
            </div>
          ) : (
            jobs.map((job, index) => (
              <Reveal key={job.id} delay={0.04 * index}>
                <article className="rounded-[22px] border border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[var(--color-bg)] p-6 shadow-[0_18px_50px_-36px_rgba(20,18,16,0.45)] sm:p-7">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--color-brand)] uppercase">
                        {job.department}
                      </p>
                      <h3 className="mt-2 font-[family-name:var(--font-display)] text-[26px] leading-tight text-[var(--color-fg)]">
                        {job.title}
                      </h3>
                      <ul className="mt-4 flex flex-wrap gap-2 text-[12px] text-[var(--color-fg-secondary)]">
                        {jobMetaPills(job).map((pill) => (
                          <li
                            key={pill}
                            className={
                              pill === "Open" || pill === "Closed"
                                ? "rounded-full bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] px-3 py-1 font-semibold text-[var(--color-brand)]"
                                : "rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3 py-1"
                            }
                          >
                            {pill}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Link
                      href={routes.careerJob(job.slug)}
                      className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[14px] bg-[var(--color-brand)] px-5 text-[14px] font-semibold text-white transition hover:opacity-90"
                    >
                      View Details
                      <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  </div>
                </article>
              </Reveal>
            ))
          )}
        </div>
      </Section>
    </SiteShell>
  );
}
