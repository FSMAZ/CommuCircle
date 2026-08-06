"use client";

import { Button } from "@commucircle/ui";
import Link from "next/link";

import { Reveal } from "@/components/marketing/reveal";
import { Section } from "@/components/marketing/section";

type CtaBandProps = {
  title: string;
  description: string;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
};

export function CtaBand({
  title,
  description,
  primary,
  secondary,
}: CtaBandProps) {
  return (
    <Section className="relative overflow-hidden bg-[var(--color-brand)] shadow-[var(--elev-3)]">
      <div
        className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-[color-mix(in_srgb,var(--color-on-brand)_10%,transparent)] blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-28 -left-16 size-80 rounded-full bg-[color-mix(in_srgb,var(--cc-ink)_18%,transparent)] blur-3xl"
        aria-hidden
      />
      <Reveal>
        <div className="relative flex max-w-[36rem] flex-col gap-[var(--space-6)]">
          <h2 className="font-[family-name:var(--font-display)] text-[length:var(--text-2xl)] font-[number:var(--font-weight-semibold)] leading-[var(--leading-2xl)] text-[var(--color-on-brand)] md:text-[length:var(--text-3xl)] md:leading-[var(--leading-3xl)]">
            {title}
          </h2>
          <p className="text-[length:var(--text-lg)] leading-[var(--leading-lg)] text-[color-mix(in_srgb,var(--color-on-brand)_88%,transparent)]">
            {description}
          </p>
          <div className="flex flex-col gap-[var(--space-3)] sm:flex-row">
            <Button
              asChild
              size="lg"
              className="bg-[var(--color-bg-elevated)] text-[var(--color-brand)] shadow-[var(--shadow-button-secondary)] hover:bg-[var(--color-bg)] hover:shadow-[var(--shadow-button-secondary-hover)]"
            >
              <Link href={primary.href}>{primary.label}</Link>
            </Button>
            {secondary ? (
              <Button
                asChild
                size="lg"
                variant="ghost"
                className="text-[var(--color-on-brand)] hover:bg-[color-mix(in_srgb,var(--color-on-brand)_12%,transparent)] hover:shadow-none"
              >
                <Link href={secondary.href}>{secondary.label}</Link>
              </Button>
            ) : null}
          </div>
        </div>
      </Reveal>
    </Section>
  );
}
