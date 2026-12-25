"use client";

import { useState, type FormEvent } from "react";

import { apiRequest, ApiError } from "@/services/api/client";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Sends a deletion request to the team, the same way the app does. */
export function DeleteAccountForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const name = text("name");
    const email = text("email");
    const reason = text("reason");

    if (name.length < 2) return setError("Please enter your full name.");
    if (!EMAIL_RE.test(email))
      return setError("Please enter the email address on your account.");
    if (!data.get("confirm"))
      return setError("Please tick the box to confirm.");

    setError(null);
    setStatus("loading");
    try {
      await apiRequest<{ ok: boolean }>("/v1/contact", {
        method: "POST",
        body: {
          name,
          email,
          organization: "Account deletion request (website)",
          message: `Please delete my CommuCircle account and personal data.\nEmail: ${email}\nReason: ${reason || "Not given"}\n\nSent from the website without signing in. Confirm the account owner by email before deleting.`,
          website: text("website") || undefined,
        },
      });
      setStatus("success");
    } catch (err) {
      setStatus("idle");
      setError(
        err instanceof ApiError
          ? err.message
          : "Couldn’t send your request. Please try again, or email us.",
      );
    }
  }

  if (status === "success") {
    return (
      <p
        role="status"
        className="rounded-2xl bg-[color-mix(in_srgb,var(--cc-color-3)_12%,transparent)] px-5 py-4 text-[15px] font-medium text-[var(--cc-color-1)]"
      >
        We have your request. We&apos;ll email you at the address you gave.
      </p>
    );
  }

  const field =
    "w-full rounded-2xl bg-[var(--color-bg-muted)] px-4 py-3 text-[15px] font-medium text-[var(--color-fg)] outline-none ring-1 ring-transparent transition placeholder:text-[var(--color-fg-muted)] focus:bg-white focus:ring-[var(--cc-color-3)]";
  const label = "mb-1.5 block text-[13px] font-semibold text-[var(--color-fg)]";

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="relative flex flex-col gap-4 rounded-[1.75rem] bg-[var(--color-bg-elevated)] p-5 ring-1 ring-[var(--color-border)] md:p-7"
    >
      {/* Honeypot: hidden from people, filled by many bots */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
      >
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className={label}>
            Name
          </label>
          <input
            id="name"
            name="name"
            autoComplete="name"
            maxLength={120}
            placeholder="Your name"
            className={field}
          />
        </div>
        <div>
          <label htmlFor="email" className={label}>
            Email on your account
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={200}
            placeholder="you@example.com"
            className={field}
          />
        </div>
      </div>
      <div>
        <label htmlFor="reason" className={label}>
          Why are you leaving?{" "}
          <span className="font-normal text-[var(--color-fg-muted)]">
            (optional)
          </span>
        </label>
        <textarea
          id="reason"
          name="reason"
          rows={3}
          maxLength={500}
          className={`${field} resize-none`}
        />
      </div>
      <label className="flex items-start gap-3 text-[14.5px] leading-snug text-[var(--color-fg)]">
        <input
          type="checkbox"
          name="confirm"
          className="mt-0.5 size-5 shrink-0 accent-[var(--cc-color-3)]"
        />
        I understand my account and data will be permanently deleted.
      </label>
      {error ? (
        <p role="alert" className="text-[14px] text-[var(--color-danger)]">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={status === "loading"}
        className="inline-flex h-12 items-center justify-center rounded-full bg-[var(--cc-color-1)] px-7 text-[15px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60 sm:self-start"
      >
        {status === "loading" ? "Sending…" : "Request deletion"}
      </button>
    </form>
  );
}
