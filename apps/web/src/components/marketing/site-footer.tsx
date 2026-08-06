"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";

import { APP_NAME, APP_TAGLINE } from "@/constants/app";
import { marketingNav, routes } from "@/constants/routes";

export function SiteFooter() {
  const year = new Date().getFullYear();
  const reduce = useReducedMotion();

  return (
    <footer className="relative isolate overflow-hidden border-t border-[color-mix(in_srgb,var(--color-border)_50%,transparent)]">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,color-mix(in_srgb,var(--color-brand)_10%,transparent),transparent_55%),radial-gradient(ellipse_at_bottom_right,color-mix(in_srgb,var(--color-brand)_6%,transparent),transparent_50%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--color-brand)_35%,transparent),transparent)]"
        aria-hidden
      />

      <div className="relative mx-auto flex w-full max-w-[var(--container-lg)] flex-col gap-[var(--space-16)] px-[var(--space-page-x)] py-[var(--space-16)] md:px-[var(--space-page-x-md)] md:py-[var(--space-20)]">
        <motion.div
          className="flex flex-col gap-[var(--space-8)] md:flex-row md:items-end md:justify-between"
          initial={reduce ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="max-w-[28rem]">
            <Link
              href={routes.home}
              className="group inline-flex items-center gap-[var(--space-3)]"
            >
              <span className="flex size-10 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-fg)] text-[var(--color-bg)] shadow-[var(--elev-1)] transition-[var(--transition-premium)] group-hover:shadow-[var(--elev-2)]">
                <svg
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden
                >
                  <circle cx="7" cy="17" r="2.2" />
                  <circle cx="17" cy="17" r="2.2" />
                  <path d="M4 17h1.2l1.4-5.2A2 2 0 0 1 8.5 10H14l3 4h1.5" />
                  <path d="M9 10V8.5A1.5 1.5 0 0 1 10.5 7H13" />
                </svg>
              </span>
              <span className="font-[family-name:var(--font-display)] text-[length:var(--text-2xl)] font-[number:var(--font-weight-semibold)] tracking-tight text-[var(--color-fg)]">
                {APP_NAME}
              </span>
            </Link>
            <p className="mt-[var(--space-4)] font-[family-name:var(--font-display)] text-[length:var(--text-xl)] font-[number:var(--font-weight-medium)] leading-[var(--leading-xl)] tracking-tight text-[var(--color-fg)]">
              {APP_TAGLINE}
            </p>
            <p className="mt-[var(--space-3)] text-[length:var(--text-sm)] leading-[var(--leading-md)] text-[var(--color-fg-muted)]">
              Arrive together, safely, calmly, as humans. Trust before the
              engine starts.
            </p>
          </div>

          <div className="flex flex-col gap-[var(--space-3)] sm:flex-row sm:items-center">
            <Button asChild size="lg">
              <Link href={routes.contact}>Start a conversation</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href={routes.safety}>Why it&apos;s safer</Link>
            </Button>
          </div>
        </motion.div>

        <div className="grid gap-[var(--space-10)] border-t border-[color-mix(in_srgb,var(--color-border)_55%,transparent)] pt-[var(--space-10)] sm:grid-cols-2 md:grid-cols-3">
          <nav aria-label="Explore" className="flex flex-col gap-[var(--space-3)]">
            <p className="text-[length:var(--text-xs)] font-[number:var(--font-weight-semibold)] uppercase tracking-[0.14em] text-[var(--color-fg-muted)]">
              Explore
            </p>
            {marketingNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="w-fit text-[length:var(--text-sm)] text-[var(--color-fg-secondary)] transition-[var(--transition-colors)] hover:text-[var(--color-brand)]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <nav aria-label="Legal" className="flex flex-col gap-[var(--space-3)]">
            <p className="text-[length:var(--text-xs)] font-[number:var(--font-weight-semibold)] uppercase tracking-[0.14em] text-[var(--color-fg-muted)]">
              Legal
            </p>
            <Link
              href={routes.privacy}
              className="w-fit text-[length:var(--text-sm)] text-[var(--color-fg-secondary)] transition-[var(--transition-colors)] hover:text-[var(--color-brand)]"
            >
              Privacy Policy
            </Link>
            <Link
              href={routes.terms}
              className="w-fit text-[length:var(--text-sm)] text-[var(--color-fg-secondary)] transition-[var(--transition-colors)] hover:text-[var(--color-brand)]"
            >
              Terms of Service
            </Link>
          </nav>

          <div className="flex flex-col gap-[var(--space-3)]">
            <p className="text-[length:var(--text-xs)] font-[number:var(--font-weight-semibold)] uppercase tracking-[0.14em] text-[var(--color-fg-muted)]">
              Talk to us
            </p>
            <a
              href="mailto:hello@commucircle.com"
              className="w-fit text-[length:var(--text-sm)] text-[var(--color-fg-secondary)] transition-[var(--transition-colors)] hover:text-[var(--color-brand)]"
            >
              hello@commucircle.com
            </a>
            <p className="mt-[var(--space-2)] max-w-[16rem] text-[length:var(--text-sm)] leading-[var(--leading-md)] text-[var(--color-fg-muted)]">
              Membership opens soon. Trust comes first.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-[var(--space-3)] border-t border-[color-mix(in_srgb,var(--color-border)_45%,transparent)] pt-[var(--space-6)] text-[length:var(--text-sm)] text-[var(--color-fg-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {APP_NAME}. All rights reserved.
          </p>
          <p className="font-[number:var(--font-weight-medium)] text-[var(--color-fg-secondary)]">
            Built for human mornings.
          </p>
        </div>
      </div>
    </footer>
  );
}
