"use client";

import { motion, useReducedMotion } from "framer-motion";

import { HomeBanner } from "@/components/marketing/home-banner";

const ease = [0.22, 1, 0.36, 1] as const;

/** Home hero stage. Site header lives in SiteShell on every page. */
export function PremiumHomeBanner() {
  const reduce = useReducedMotion();

  return (
    <section className="relative overflow-hidden bg-[var(--color-bg)] pb-[var(--space-8)] md:pb-[var(--space-12)]">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--color-brand)_7%,transparent),transparent_58%)]"
        aria-hidden
      />

      <motion.div
        className="relative mx-auto w-full max-w-[1200px] bg-transparent"
        initial={reduce ? false : { opacity: 0, x: 64 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.85, ease }}
      >
        <HomeBanner />
      </motion.div>
    </section>
  );
}
