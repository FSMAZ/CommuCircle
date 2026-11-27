"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft } from "lucide-react";

import { AuthInput, AuthLabel } from "@/components/auth/auth-field";
import { Reveal } from "@/components/marketing/reveal";
import { SiteShell } from "@/components/marketing/site-shell";
import { routes } from "@/constants/routes";
import { getMe } from "@/features/auth/api";
import {
  getCareersJob,
  getHrContact,
  getMyJobApplication,
  submitJobApplication,
} from "@/features/careers/api";
import type {
  HrContact,
  JobApplicationSummary,
  JobListing,
} from "@/features/careers/types";
import { ApiError } from "@/services/api/client";

type Status = "loading" | "ready" | "submitting" | "success" | "error";

export function CareersApplyPage({ slug }: { slug: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<JobListing | null>(null);
  const [hr, setHr] = useState<HrContact | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<JobApplicationSummary | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      try {
        const me = await getMe();
        if (cancelled) return;
        const [jobRes, mine, contact] = await Promise.all([
          getCareersJob(slug),
          getMyJobApplication(slug),
          getHrContact().catch(() => null),
        ]);
        if (cancelled) return;
        setJob(jobRes.job);
        if (contact) setHr(contact);
        setFullName(me.displayName || "");
        setEmail(me.email || "");
        setPhone(me.phoneE164 || "");
        if (mine.application) {
          setResult(mine.application);
          setStatus("success");
          return;
        }
        setStatus("ready");
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          // Apply requires a real CommuCircle account (register or sign in).
          router.replace(routes.signUpWithNext(routes.careerApply(slug)));
          return;
        }
        setError(
          err instanceof ApiError
            ? err.message
            : "Couldn’t open the application form.",
        );
        setStatus("error");
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, [router, slug]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const formEl = event.currentTarget;
    const data = new FormData(formEl);
    const cv = data.get("cv");
    if (!(cv instanceof File) || cv.size === 0) {
      setError("Upload your CV / resume (PDF or DOC/DOCX).");
      return;
    }
    if (cv.size > 5 * 1024 * 1024) {
      setError("CV must be 5MB or smaller.");
      return;
    }

    const payload = new FormData();
    payload.set("fullName", fullName.trim());
    payload.set("email", email.trim());
    payload.set("phone", phone.trim());
    const portfolioUrl = String(data.get("portfolioUrl") ?? "").trim();
    const linkedinUrl = String(data.get("linkedinUrl") ?? "").trim();
    const experience = String(data.get("experience") ?? "").trim();
    const coverLetter = String(data.get("coverLetter") ?? "").trim();
    if (portfolioUrl) payload.set("portfolioUrl", portfolioUrl);
    if (linkedinUrl) payload.set("linkedinUrl", linkedinUrl);
    if (experience) payload.set("experience", experience);
    if (coverLetter) payload.set("coverLetter", coverLetter);
    payload.set("cv", cv);

    setStatus("submitting");
    try {
      const res = await submitJobApplication(slug, payload);
      setResult(res.application);
      setStatus("success");
    } catch (err) {
      setStatus("ready");
      if (err instanceof ApiError && err.code === "ALREADY_APPLIED") {
        setError("You already applied for this role.");
        const mine = await getMyJobApplication(slug).catch(() => null);
        if (mine?.application) {
          setResult(mine.application);
          setStatus("success");
        }
        return;
      }
      setError(
        err instanceof ApiError
          ? err.message
          : "Couldn’t submit your application. Try again.",
      );
    }
  }

  return (
    <SiteShell>
      <section className="mx-auto w-full max-w-[720px] px-[var(--space-page-x)] pb-20 pt-[calc(var(--space-16)+4rem)]">
        <Link
          href={routes.careerJob(slug)}
          className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--color-fg-muted)] transition hover:text-[var(--color-fg)]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to role
        </Link>

        {status === "loading" ? (
          <p className="mt-8 text-[15px] text-[var(--color-fg-muted)]">
            Preparing your application…
          </p>
        ) : null}

        {status === "error" ? (
          <p className="mt-8 text-[15px] text-[var(--color-danger)]" role="alert">
            {error}
          </p>
        ) : null}

        {status === "success" && result ? (
          <Reveal>
            <div className="mt-8 rounded-[24px] border border-[color-mix(in_srgb,var(--color-brand)_22%,transparent)] bg-[color-mix(in_srgb,var(--color-brand)_6%,transparent)] p-8">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--color-brand)]">
                Application submitted
              </p>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-[clamp(1.75rem,3vw,2.4rem)] text-[var(--color-fg)]">
                Your application has been successfully submitted!
              </h1>
              <p className="mt-4 text-[15px] leading-relaxed text-[var(--color-fg-secondary)]">
                Thank you for your interest in joining our team. Our HR team will
                review your application and contact you if your profile matches
                our requirements.
              </p>
              <dl className="mt-8 grid gap-4 text-[14px] sm:grid-cols-2">
                <div>
                  <dt className="text-[var(--color-fg-muted)]">Role</dt>
                  <dd className="mt-1 font-semibold text-[var(--color-fg)]">
                    {result.jobTitle}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-fg-muted)]">Reference</dt>
                  <dd className="mt-1 font-semibold text-[var(--color-fg)]">
                    {result.referenceNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-fg-muted)]">Submitted</dt>
                  <dd className="mt-1 font-semibold text-[var(--color-fg)]">
                    {new Date(result.createdAt).toLocaleString()}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-fg-muted)]">Status</dt>
                  <dd className="mt-1 font-semibold text-[var(--color-fg)]">
                    Submitted
                  </dd>
                </div>
              </dl>
              {hr ? (
                <p className="mt-8 text-[14px] text-[var(--color-fg-secondary)]">
                  Questions?{" "}
                  <a
                    href={`mailto:${hr.email}`}
                    className="font-medium text-[var(--color-brand)]"
                  >
                    {hr.email}
                  </a>{" "}
                  ·{" "}
                  <a
                    href={`tel:${hr.phone}`}
                    className="font-medium text-[var(--color-brand)]"
                  >
                    {hr.phoneDisplay}
                  </a>
                </p>
              ) : null}
            </div>
          </Reveal>
        ) : null}

        {(status === "ready" || status === "submitting") && job ? (
          <Reveal>
            <div className="mt-8">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--color-brand)]">
                {job.company}
              </p>
              <h1 className="mt-2 font-[family-name:var(--font-display)] text-[clamp(1.8rem,3vw,2.5rem)] text-[var(--color-fg)]">
                Apply — {job.title}
              </h1>
              <p className="mt-3 text-[15px] text-[var(--color-fg-secondary)]">
                Required fields are marked. CV uploads are stored privately and
                shared only with HR.
              </p>

              <form
                onSubmit={onSubmit}
                className="mt-8 flex flex-col gap-5"
                noValidate
              >
                <div>
                  <AuthLabel htmlFor="fullName">Full name</AuthLabel>
                  <AuthInput
                    id="fullName"
                    name="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    disabled={status === "submitting"}
                    autoComplete="name"
                  />
                </div>
                <div>
                  <AuthLabel htmlFor="email">Email address</AuthLabel>
                  <AuthInput
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={status === "submitting"}
                    autoComplete="email"
                  />
                </div>
                <div>
                  <AuthLabel htmlFor="phone">Phone number</AuthLabel>
                  <AuthInput
                    id="phone"
                    name="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    disabled={status === "submitting"}
                    autoComplete="tel"
                    placeholder="+92 3XX XXXXXXX"
                  />
                </div>
                <div>
                  <AuthLabel htmlFor="cv">Upload CV / Resume (PDF preferred)</AuthLabel>
                  <input
                    id="cv"
                    name="cv"
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    required
                    disabled={status === "submitting"}
                    className="mt-1 block w-full rounded-[12px] border border-[color-mix(in_srgb,var(--color-fg)_12%,transparent)] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-3 py-3 text-[14px] text-[var(--color-fg)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--color-brand)] file:px-3 file:py-1.5 file:text-[12px] file:font-semibold file:text-white"
                  />
                  <p className="mt-1.5 text-[12px] text-[var(--color-fg-muted)]">
                    PDF, DOC, or DOCX · max 5MB
                  </p>
                </div>
                <div>
                  <AuthLabel htmlFor="portfolioUrl">Portfolio URL (optional)</AuthLabel>
                  <AuthInput
                    id="portfolioUrl"
                    name="portfolioUrl"
                    type="url"
                    placeholder="https://"
                    disabled={status === "submitting"}
                  />
                </div>
                <div>
                  <AuthLabel htmlFor="linkedinUrl">
                    LinkedIn profile URL (optional)
                  </AuthLabel>
                  <AuthInput
                    id="linkedinUrl"
                    name="linkedinUrl"
                    type="url"
                    placeholder="https://linkedin.com/in/…"
                    disabled={status === "submitting"}
                  />
                </div>
                <div>
                  <AuthLabel htmlFor="experience">
                    Previous experience (optional)
                  </AuthLabel>
                  <textarea
                    id="experience"
                    name="experience"
                    rows={4}
                    disabled={status === "submitting"}
                    className="mt-1 w-full rounded-[12px] border border-[color-mix(in_srgb,var(--color-fg)_12%,transparent)] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-3 py-3 text-[14px] text-[var(--color-fg)] outline-none focus:shadow-[0_0_0_1.5px_var(--color-brand)]"
                  />
                </div>
                <div>
                  <AuthLabel htmlFor="coverLetter">
                    Short cover letter / introduction (optional)
                  </AuthLabel>
                  <textarea
                    id="coverLetter"
                    name="coverLetter"
                    rows={5}
                    disabled={status === "submitting"}
                    className="mt-1 w-full rounded-[12px] border border-[color-mix(in_srgb,var(--color-fg)_12%,transparent)] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-3 py-3 text-[14px] text-[var(--color-fg)] outline-none focus:shadow-[0_0_0_1.5px_var(--color-brand)]"
                  />
                </div>

                {error ? (
                  <p className="text-[13px] text-[var(--color-danger)]" role="alert">
                    {error}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={status === "submitting"}
                  className="mt-2 inline-flex min-h-12 items-center justify-center rounded-[14px] bg-[var(--color-brand)] px-6 text-[15px] font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
                >
                  {status === "submitting"
                    ? "Submitting…"
                    : "Submit application"}
                </button>
              </form>

              {hr ? (
                <div className="mt-10 border-t border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] pt-6">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-fg-muted)]">
                    Contact HR
                  </p>
                  <p className="mt-3 text-[14px]">
                    <a
                      href={`mailto:${hr.email}`}
                      className="font-medium text-[var(--color-brand)]"
                    >
                      {hr.email}
                    </a>
                  </p>
                  <p className="mt-2 text-[14px]">
                    <a
                      href={`tel:${hr.phone}`}
                      className="font-medium text-[var(--color-brand)]"
                    >
                      {hr.phoneDisplay}
                    </a>
                  </p>
                </div>
              ) : null}
            </div>
          </Reveal>
        ) : null}
      </section>
    </SiteShell>
  );
}
