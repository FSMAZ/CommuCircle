"use client";

import { Button, Input, Label, Textarea } from "@commucircle/ui";
import { useState, type FormEvent } from "react";

import { Reveal } from "@/components/marketing/reveal";
import { apiRequest, ApiError } from "@/services/api/client";

type Status = "idle" | "loading" | "success" | "error";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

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
          message,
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

  return (
    <Reveal>
      <form
        onSubmit={onSubmit}
        className="relative flex flex-col gap-[var(--space-5)]"
        noValidate
      >
        {/* Honeypot — hidden from people, filled by many bots */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
        >
          <Label htmlFor="website">Website</Label>
          <Input
            id="website"
            name="website"
            tabIndex={-1}
            autoComplete="off"
          />
        </div>
        <div className="flex flex-col gap-[var(--space-2)]">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            required
            minLength={2}
            maxLength={120}
            placeholder="Your name"
          />
        </div>
        <div className="flex flex-col gap-[var(--space-2)]">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={200}
            placeholder="you@company.com"
          />
        </div>
        <div className="flex flex-col gap-[var(--space-2)]">
          <Label htmlFor="organization">Company or university</Label>
          <Input
            id="organization"
            name="organization"
            autoComplete="organization"
            maxLength={160}
            placeholder="Optional"
          />
        </div>
        <div className="flex flex-col gap-[var(--space-2)]">
          <Label htmlFor="message">How can we help?</Label>
          <Textarea
            id="message"
            name="message"
            required
            minLength={10}
            maxLength={4000}
            placeholder="Tell us about your circle, your commute corridor, or your question."
          />
        </div>
        {status === "error" && error ? (
          <p
            className="text-[length:var(--text-sm)] text-[var(--color-danger)]"
            role="alert"
          >
            {error}
          </p>
        ) : null}
        {status === "success" ? (
          <p
            className="text-[length:var(--text-sm)] text-[var(--color-fg-secondary)]"
            role="status"
          >
            Thanks — your message is on its way to the team.
          </p>
        ) : null}
        <Button
          type="submit"
          size="lg"
          className="w-full sm:w-auto"
          disabled={status === "loading"}
        >
          {status === "loading" ? "Sending…" : "Send message"}
        </Button>
        <p className="text-[length:var(--text-sm)] text-[var(--color-fg-muted)]">
          Or email{" "}
          <a
            href="mailto:hello@commucircle.com"
            className="text-[var(--color-brand)] underline-offset-4 hover:underline"
          >
            hello@commucircle.com
          </a>{" "}
          directly.
        </p>
      </form>
    </Reveal>
  );
}
