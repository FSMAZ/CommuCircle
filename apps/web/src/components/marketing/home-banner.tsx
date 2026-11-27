"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";

import { HeroCommuteScene } from "@/components/marketing/hero-commute-scene";
import { routes } from "@/constants/routes";
import { homeCopy } from "@/features/marketing/content/home";

const ease = [0.22, 1, 0.36, 1] as const;

export function HomeBanner() {
  const reduce = useReducedMotion();

  return (
    <section className="relative overflow-hidden bg-[var(--color-bg)]">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,color-mix(in_srgb,var(--color-brand)_8%,transparent),transparent)]"
        aria-hidden
      />

      <div className="relative mx-auto grid w-full max-w-[var(--container-lg)] gap-10 px-[var(--space-page-x)] pb-14 pt-[calc(5.5rem+env(safe-area-inset-top))] md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:items-center md:gap-14 md:px-[var(--space-page-x-md)] md:pb-24 md:pt-[calc(7rem+env(safe-area-inset-top))] lg:gap-20 lg:pt-40">
        <div className="flex flex-col items-start text-left">
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease }}
            className="mb-4 inline-flex items-center gap-2 text-[length:var(--text-xs)] font-[number:var(--font-weight-semibold)] uppercase tracking-[0.18em] text-[var(--color-brand)] md:mb-6"
          >
            <span
              className="size-1.5 rounded-full bg-[var(--color-brand)]"
              aria-hidden
            />
            {homeCopy.hero.eyebrow}
          </motion.p>

          <motion.h1
            className="font-[family-name:var(--font-display)] text-[clamp(2.35rem,8.5vw,4.5rem)] font-[number:var(--font-weight-semibold)] leading-[1.02] tracking-[-0.03em] text-[var(--color-fg)]"
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.05, ease }}
          >
            {homeCopy.hero.headline}
          </motion.h1>

          <motion.p
            className="mt-4 max-w-md text-[length:var(--text-lg)] font-[number:var(--font-weight-medium)] leading-[var(--leading-xl)] text-[var(--color-fg)] sm:text-[length:var(--text-xl)] md:mt-5 md:text-[length:var(--text-2xl)]"
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.12, ease }}
          >
            {homeCopy.hero.subline}
          </motion.p>

          <motion.p
            className="mt-4 max-w-lg text-[length:var(--text-md)] leading-[var(--leading-lg)] text-[var(--color-fg-secondary)] md:mt-5 md:text-[length:var(--text-lg)]"
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.18, ease }}
          >
            {homeCopy.hero.body}
          </motion.p>

          <motion.div
            className="mt-8 flex w-full flex-col gap-3 sm:mt-10 sm:flex-row sm:items-center"
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.24, ease }}
          >
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href={routes.signUp}>{homeCopy.hero.primaryCta}</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="w-full sm:w-auto"
            >
              <Link href={routes.signIn}>{homeCopy.hero.secondaryCta}</Link>
            </Button>
          </motion.div>
        </div>

        <motion.div
          className="relative mx-auto w-full md:max-w-none"
          initial={reduce ? false : { opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.2, ease }}
        >
          <HeroCommuteScene />
        </motion.div>
      </div>
    </section>
  );
}
