"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Briefcase, Globe2, Sparkles, Users } from "lucide-react";

import { PageHero } from "@/components/marketing/page-hero";
import { Reveal, RevealText } from "@/components/marketing/reveal";
import { Section, SectionHeading } from "@/components/marketing/section";
import { SiteShell } from "@/components/marketing/site-shell";
import { routes } from "@/constants/routes";
import {
  jobTypeLabel,
  listCareersJobs,
  workModeLabel,
} from "@/features/careers/api";
import type { JobListing } from "@/features/careers/types";
import { ApiError } from "@/services/api/client";

const WHY = [
  {
    icon: Globe2,
    title: "Remote-friendly",
    copy: "Collaborate from anywhere with clear goals and flexible rhythms.",
  },
  {
    icon: Sparkles,
    title: "Learn by building",
    copy: "Grow through real product work, not busywork or theory alone.",
  },
  {
    icon: Briefcase,
    title: "Real technology products",
    copy: "Ship features people use every day across mobility and community.",
  },
  {
    icon: Users,
    title: "Collaborative culture",
    copy: "Work with a focused team that values craft, curiosity, and kindness.",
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
      <PageHero
        brand="Careers"
        title="Build Your Career With Us"
        description="Join a growing technology-driven team building trusted daily commute experiences. Explore open roles and apply in a few clear steps."
        imageSrc="/images/landing/cc-dawn-journey.jpg"
        imageAlt="Dawn commute path representing career growth"
        actions={
          <a
            href="#open-positions"
            className="inline-flex min-h-12 items-center justify-center rounded-[14px] bg-[var(--color-brand)] px-6 text-[15px] font-semibold text-white transition hover:opacity-90"
          >
            Explore Open Positions
          </a>
        }
      />

      <Section className="bg-[var(--color-bg)]">
        <RevealText>
          <SectionHeading
            eyebrow="Why join us"
            title="Work that compounds your craft."
            description="We look for people who care about clarity, ownership, and building products that feel human."
          />
        </RevealText>
        <div className="mt-[var(--space-10)] grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WHY.map((item, index) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.title} delay={0.05 * index}>
                <div className="h-full rounded-[20px] border border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[color-mix(in_srgb,var(--color-fg)_3%,transparent)] p-6">
                  <Icon
                    className="mb-4 size-5 text-[var(--color-brand)]"
                    aria-hidden
                  />
                  <h3 className="font-[family-name:var(--font-display)] text-[20px] text-[var(--color-fg)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[var(--color-fg-secondary)]">
                    {item.copy}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </Section>

      <Section id="open-positions" className="bg-[var(--color-bg-elevated)]">
        <RevealText>
          <SectionHeading
            eyebrow="Open positions"
            title="Roles ready for the right people."
            description="Browse openings below. Job details are public — you’ll only sign in when you’re ready to apply."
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
            <div className="rounded-[20px] border border-dashed border-[color-mix(in_srgb,var(--color-fg)_16%,transparent)] px-6 py-10 text-center">
              <p className="text-[16px] font-semibold text-[var(--color-fg)]">
                No open roles right now
              </p>
              <p className="mt-2 text-[14px] text-[var(--color-fg-secondary)]">
                Check back soon, or follow CommuCircle for new openings.
              </p>
            </div>
          ) : (
            jobs.map((job, index) => (
              <Reveal key={job.id} delay={0.04 * index}>
                <article className="rounded-[22px] border border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[var(--color-bg)] p-6 shadow-[0_18px_50px_-36px_rgba(20,18,16,0.45)] sm:p-7">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-brand)]">
                        {job.company} · {job.department}
                      </p>
                      <h3 className="mt-2 font-[family-name:var(--font-display)] text-[26px] leading-tight text-[var(--color-fg)]">
                        {job.title}
                      </h3>
                      <ul className="mt-4 flex flex-wrap gap-2 text-[12px] text-[var(--color-fg-secondary)]">
                        <li className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3 py-1">
                          {jobTypeLabel(job.jobType)}
                        </li>
                        <li className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3 py-1">
                          {workModeLabel(job.workMode)}
                        </li>
                        <li className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3 py-1">
                          {job.location}
                        </li>
                        <li className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3 py-1">
                          {job.experienceLevel}
                        </li>
                        <li className="rounded-full bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] px-3 py-1 font-semibold text-[var(--color-brand)]">
                          {job.status === "open" ? "Open" : "Closed"}
                        </li>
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
