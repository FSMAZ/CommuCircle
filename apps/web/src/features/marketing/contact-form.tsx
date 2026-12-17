"use client";

import { useState, type FormEvent } from "react";

import { apiRequest, ApiError } from "@/services/api/client";

type Status = "idle" | "loading" | "success" | "error";

const TOPICS = [
  "General",
  "Partnership",
  "Safety",
  "Press",
  "Careers",
] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>("General");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const organization = String(data.get("organization") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    const website = String(data.get("website") ?? "").trim();

    if (name.length < 2) {
      setStatus("error");
      setError("Please enter your full name.");
      return;
    }
    if (!EMAIL_RE.test(email)) {
      setStatus("error");
      setError("Please enter a valid email address.");
      return;
    }
    if (message.length < 10) {
      setStatus("error");
      setError("Please write a short message (at least 10 characters).");
      return;
    }

    setStatus("loading");
    try {
      await apiRequest<{ ok: boolean }>("/v1/contact", {
        method: "POST",
        body: {
          name,
          email,
          organization: organization || undefined,
          message: topic === "General" ? message : `[${topic}] ${message}`,
          website: website || undefined,
        },
      });
      setStatus("success");
      form.reset();
    } catch (err) {
      setStatus("error");
      setError(
        err instanceof ApiError
          ? err.message
          : "Couldn’t send your message. Please try again or email us directly.",
      );
    }
  }

  const field =
    "w-full rounded-2xl bg-[var(--color-bg-muted)] px-4 py-3 text-[15px] font-medium text-[var(--color-fg)] outline-none ring-1 ring-transparent transition placeholder:text-[var(--color-fg-muted)] focus:bg-white focus:ring-[var(--cc-color-3)]";
  const label = "mb-1.5 block text-[13px] font-semibold text-[var(--color-fg)]";

  return (
    <form
      onSubmit={onSubmit}
      className="relative flex flex-col gap-4"
      noValidate
    >
      {/* Honeypot: hidden from people, filled by many bots */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
      >
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <fieldset>
        <legend className={label}>What&apos;s it about?</legend>
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={topic === t}
              onClick={() => setTopic(t)}
              className={
                topic === t
                  ? "rounded-full bg-[var(--cc-color-1)] px-4 py-1.5 text-[13.5px] font-semibold text-white"
                  : "rounded-full bg-[var(--color-bg-muted)] px-4 py-1.5 text-[13.5px] font-semibold text-[var(--color-fg-secondary)] transition-colors hover:text-[var(--color-fg)]"
              }
            >
              {t}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className={label}>
            Name
          </label>
          <input
            id="name"
            name="name"
            autoComplete="name"
            required
            minLength={2}
            maxLength={120}
            placeholder="Your name"
            className={field}
          />
        </div>
        <div>
          <label htmlFor="email" className={label}>
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={200}
            placeholder="you@company.com"
            className={field}
          />
        </div>
      </div>
      <div>
        <label htmlFor="organization" className={label}>
          Company or university{" "}
          <span className="font-normal text-[var(--color-fg-muted)]">
            (optional)
          </span>
        </label>
        <input
          id="organization"
          name="organization"
          autoComplete="organization"
          maxLength={160}
          placeholder="Where you work or study"
          className={field}
        />
      </div>
      <div>
        <label htmlFor="message" className={label}>
          Your message
        </label>
        <textarea
          id="message"
          name="message"
          required
          minLength={10}
          maxLength={4000}
          rows={4}
          placeholder="Your area, where you're headed, or the question on your mind."
          className={`${field} resize-none`}
        />
      </div>
      {status === "error" && error ? (
        <p className="text-[14px] text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      ) : null}
      {status === "success" ? (
        <p
          className="rounded-2xl bg-[color-mix(in_srgb,var(--cc-color-3)_12%,transparent)] px-4 py-3 text-[14px] font-medium text-[var(--cc-color-1)]"
          role="status"
        >
          Thanks. Your message is with the team, and someone will write back.
        </p>
      ) : null}
      <button
        type="submit"
        disabled={status === "loading"}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[var(--cc-color-3)] px-7 text-[15px] font-semibold text-white transition-colors hover:bg-[var(--cc-color-1)] disabled:opacity-60 sm:self-start"
      >
        {status === "loading" ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
