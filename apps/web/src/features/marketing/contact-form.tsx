"use client";

import { Button, Input, Label, Textarea } from "@commucircle/ui";
import { useState, type FormEvent } from "react";

import { Reveal } from "@/components/marketing/reveal";

type Status = "idle" | "ready" | "error";

export function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const organization = String(data.get("organization") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();

    if (!name || !email || !message) {
      setStatus("error");
      return;
    }

    const subject = encodeURIComponent(
      organization
        ? `CommuCircle inquiry, ${organization}`
        : "CommuCircle inquiry",
    );
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\nOrganization: ${organization || "-"}\n\n${message}`,
    );

    setStatus("ready");
    window.location.href = `mailto:hello@commucircle.com?subject=${subject}&body=${body}`;
  }

  return (
    <Reveal>
      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-[var(--space-5)]"
        noValidate
      >
        <div className="flex flex-col gap-[var(--space-2)]">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            required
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
            placeholder="you@company.com"
          />
        </div>
        <div className="flex flex-col gap-[var(--space-2)]">
          <Label htmlFor="organization">Company or university</Label>
          <Input
            id="organization"
            name="organization"
            autoComplete="organization"
            placeholder="Optional"
          />
        </div>
        <div className="flex flex-col gap-[var(--space-2)]">
          <Label htmlFor="message">How can we help?</Label>
          <Textarea
            id="message"
            name="message"
            required
            placeholder="Tell us about your circle, your commute corridor, or your question."
          />
        </div>
        {status === "error" ? (
          <p className="text-[length:var(--text-sm)] text-[var(--color-danger)]" role="alert">
            Please add your name, email, and a short message.
          </p>
        ) : null}
        {status === "ready" ? (
          <p className="text-[length:var(--text-sm)] text-[var(--color-fg-secondary)]" role="status">
            Opening your email app…
          </p>
        ) : null}
        <Button type="submit" size="lg" className="w-full sm:w-auto">
          Send message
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
