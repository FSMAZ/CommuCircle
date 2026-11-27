"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";

import { Reveal, RevealText } from "@/components/marketing/reveal";
import { Section, SectionHeading } from "@/components/marketing/section";
import { SiteShell } from "@/components/marketing/site-shell";
import { routes } from "@/constants/routes";
import {
  getCareersJob,
  getHrContact,
  getMyJobApplication,
  jobTypeLabel,
  workModeLabel,
} from "@/features/careers/api";
import type {
  HrContact,
  JobApplicationSummary,
  JobListing,
} from "@/features/careers/types";
import { getMe } from "@/features/auth/api";
import { ApiError } from "@/services/api/client";

export function JobDetailPage({ slug }: { slug: string }) {
  const [job, setJob] = useState<JobListing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [authed, setAuthed] = useState(false);
  const [hr, setHr] = useState<HrContact | null>(null);
  const [existing, setExisting] = useState<JobApplicationSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCareersJob(slug)
      .then((res) => {
        if (!cancelled) setJob(res.job);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiError ? err.message : "Job listing unavailable.",
          );
        }
      });

    getMe()
      .then(async () => {
        if (cancelled) return;
        setAuthed(true);
        const [contact, mine] = await Promise.all([
          getHrContact().catch(() => null),
          getMyJobApplication(slug).catch(() => ({ application: null })),
        ]);
        if (cancelled) return;
        if (contact) setHr(contact);
        setExisting(mine.application);
      })
      .catch(() => {
        if (!cancelled) setAuthed(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const applyHref = routes.careerApply(slug);
  // Guests must register/sign in before applying; job details stay public.
  const applyCta = existing
    ? null
    : authed
      ? applyHref
      : routes.signUpWithNext(applyHref);
  const signInCta = routes.signInWithNext(applyHref);

  return (
    <SiteShell>
      <Section className="bg-[var(--color-bg)] pt-[calc(var(--space-16)+4rem)]">
        <Link
          href={routes.careers}
          className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--color-fg-muted)] transition hover:text-[var(--color-fg)]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          All careers
        </Link>

        {error ? (
          <p className="mt-8 text-[15px] text-[var(--color-danger)]" role="alert">
            {error}
          </p>
        ) : !job ? (
          <p className="mt-8 text-[15px] text-[var(--color-fg-muted)]">
            Loading role details…
          </p>
        ) : (
          <div className="mt-8 grid gap-12 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <RevealText>
                <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--color-brand)]">
                  {job.company} · {job.department}
                </p>
                <h1 className="mt-3 font-[family-name:var(--font-display)] text-[clamp(2rem,4vw,3.25rem)] leading-[1.08] text-[var(--color-fg)]">
                  {job.title}
                </h1>
                <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-[var(--color-fg-secondary)]">
                  {job.summary}
                </p>
              </RevealText>

              <Reveal delay={0.06}>
                <ul className="mt-6 flex flex-wrap gap-2 text-[12px] text-[var(--color-fg-secondary)]">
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
              </Reveal>

              <JobList
                title="Responsibilities"
                items={job.responsibilities}
                delay={0.08}
              />
              <JobList
                title="Requirements"
                items={job.requirements}
                delay={0.1}
              />
              <JobList title="Benefits" items={job.benefits} delay={0.12} />
            </div>

            <aside className="lg:sticky lg:top-28 lg:self-start">
              <Reveal delay={0.08}>
                <div className="rounded-[22px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[color-mix(in_srgb,var(--color-brand)_5%,var(--color-bg))] p-6">
                  <SectionHeading
                    eyebrow="Apply"
                    title={
                      existing
                        ? "Application received"
                        : "Ready to join the team?"
                    }
                    description={
                      existing
                        ? `Reference ${existing.referenceNumber}. Our HR team will follow up if there’s a fit.`
                        : "Anyone can read this role. Applying requires a CommuCircle account — register once, then submit your CV."
                    }
                  />

                  {existing ? (
                    <p className="mt-5 text-[13px] text-[var(--color-fg-secondary)]">
                      Status:{" "}
                      <span className="font-semibold text-[var(--color-fg)]">
                        Submitted
                      </span>
                    </p>
                  ) : job.status !== "open" ? (
                    <p className="mt-5 text-[14px] text-[var(--color-fg-muted)]">
                      This role is currently closed.
                    </p>
                  ) : applyCta ? (
                    <Link
                      href={applyCta}
                      className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-[14px] bg-[var(--color-brand)] px-5 text-[15px] font-semibold text-white transition hover:opacity-90"
                    >
                      {authed ? "Apply Now" : "Register to Apply"}
                    </Link>
                  ) : null}

                  {!authed && job.status === "open" ? (
                    <p className="mt-4 text-[13px] text-[var(--color-fg-muted)]">
                      Already registered?{" "}
                      <Link
                        href={signInCta}
                        className="font-medium text-[var(--color-brand)] underline-offset-2 hover:underline"
                      >
                        Sign in
                      </Link>{" "}
                      — you’ll return straight to the application form.
                    </p>
                  ) : null}

                  {authed && hr ? (
                    <div className="mt-8 border-t border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] pt-6">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-fg-muted)]">
                        Contact HR
                      </p>
                      <p className="mt-3 text-[14px] text-[var(--color-fg)]">
                        <a
                          href={`mailto:${hr.email}`}
                          className="font-medium text-[var(--color-brand)] underline-offset-2 hover:underline"
                        >
                          {hr.email}
                        </a>
                      </p>
                      <p className="mt-2 text-[14px] text-[var(--color-fg)]">
                        <a
                          href={`tel:${hr.phone}`}
                          className="font-medium text-[var(--color-brand)] underline-offset-2 hover:underline"
                        >
                          {hr.phoneDisplay}
                        </a>
                      </p>
                    </div>
                  ) : null}
                </div>
              </Reveal>
            </aside>
          </div>
        )}
      </Section>
    </SiteShell>
  );
}

function JobList({
  title,
  items,
  delay,
}: {
  title: string;
  items: string[];
  delay: number;
}) {
  if (!items.length) return null;
  return (
    <Reveal delay={delay}>
      <div className="mt-10">
        <h2 className="font-[family-name:var(--font-display)] text-[24px] text-[var(--color-fg)]">
          {title}
        </h2>
        <ul className="mt-4 flex flex-col gap-3">
          {items.map((item) => (
            <li
              key={item}
              className="flex gap-3 text-[15px] leading-relaxed text-[var(--color-fg-secondary)]"
            >
              <span
                className="mt-2 size-1.5 shrink-0 rounded-full bg-[var(--color-brand)]"
                aria-hidden
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  );
}
