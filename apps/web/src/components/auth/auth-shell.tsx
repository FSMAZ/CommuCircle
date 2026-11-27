"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { BrandLogo } from "@/components/brand-logo";
import { AuthParticles } from "@/components/auth/auth-particles";
import { APP_NAME } from "@/constants/app";
import { routes } from "@/constants/routes";

const ease = [0.22, 1, 0.36, 1] as const;

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  /** Stronger stage for sign-in / sign-up. */
  premium?: boolean;
};

export function AuthShell({
  title,
  subtitle,
  children,
  premium = false,
}: AuthShellProps) {
  const reduce = useReducedMotion();

  return (
    <div className="relative flex min-h-svh flex-col overflow-x-hidden bg-[var(--color-bg)]">
      <AuthAtmosphere reduce={Boolean(reduce)} premium={premium} />

      <header className="relative z-20 grid min-h-12 grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8">
        <motion.div
          className="relative z-10 justify-self-start"
          initial={reduce ? false : { opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, ease }}
        >
          <Link
            href={routes.home}
            className="group inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-fg)]"
          >
            <span className="flex size-10 items-center justify-center rounded-[12px] bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] transition-transform duration-300 group-hover:-translate-x-0.5">
              <ArrowLeft className="size-4" aria-hidden />
            </span>
            <span className="hidden sm:inline">Back to home</span>
          </Link>
        </motion.div>

        <motion.div
          className="justify-self-center"
          initial={reduce ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.05, ease }}
        >
          <BrandLogo size={28} showName={false} className="sm:hidden" />
          <BrandLogo size={32} showName={false} className="hidden sm:inline-flex" />
        </motion.div>

        <span className="justify-self-end size-10" aria-hidden />
      </header>

      <main
        id="main-content"
        className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-14"
      >
        <motion.div
          className={[
            "flex w-full max-w-[22.5rem] flex-col sm:max-w-[24rem] md:max-w-[26rem]",
            premium
              ? "rounded-[24px] bg-[color-mix(in_srgb,var(--color-bg)_78%,transparent)] px-4 py-7 shadow-[0_24px_80px_-40px_color-mix(in_srgb,var(--color-fg)_35%,transparent)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_7%,transparent)] backdrop-blur-md sm:rounded-[28px] sm:px-8 sm:py-10"
              : "",
          ].join(" ")}
          initial={reduce ? false : { opacity: 0, y: 28, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, ease }}
        >
          {premium ? (
            <motion.p
              className="mb-3 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--color-brand)]"
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12, ease }}
            >
              {APP_NAME}
            </motion.p>
          ) : null}

          <motion.h1
            className="font-[family-name:var(--font-display)] text-[1.85rem] font-semibold leading-[1.12] tracking-[-0.04em] text-[var(--color-fg)] sm:text-[2.35rem]"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: reduce ? 0 : 0.16, ease }}
          >
            {title}
          </motion.h1>

          <motion.p
            className="mt-3 max-w-[22rem] text-[15px] leading-relaxed text-[var(--color-fg-muted)] sm:text-[16px]"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: reduce ? 0 : 0.24, ease }}
          >
            {subtitle}
          </motion.p>

          <motion.div
            className="mt-9 w-full"
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: reduce ? 0 : 0.32, ease }}
          >
            {children}
          </motion.div>
        </motion.div>
      </main>
    </div>
  );
}

function AuthAtmosphere({
  reduce,
  premium,
}: {
  reduce: boolean;
  premium: boolean;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_55%_at_50%_-8%,color-mix(in_srgb,var(--color-brand)_14%,transparent),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_88%,color-mix(in_srgb,var(--color-brand)_8%,transparent),transparent_42%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_92%_18%,color-mix(in_srgb,var(--cc-color-2)_10%,transparent),transparent_38%)]" />

      {/* Soft paper grain */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      {premium ? (
        <>
          {/* Static washes: avoid animated blur orbs (scroll jank) */}
          <div className="absolute -left-24 top-[18%] size-[20rem] rounded-full bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] blur-3xl" />
          <div className="absolute -right-20 bottom-[12%] size-[22rem] rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_10%,transparent)] blur-3xl" />
          {!reduce ? <AuthParticles enabled /> : null}
        </>
      ) : null}

      {/* Slow route arc suggestion */}
      {premium ? (
        <svg
          className="absolute inset-x-0 top-[12%] mx-auto h-40 w-[min(92%,42rem)] opacity-[0.14]"
          viewBox="0 0 640 160"
          fill="none"
        >
          <motion.path
            d="M40 110 C 180 20, 300 150, 420 60 S 580 40, 600 90"
            stroke="var(--color-brand)"
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={reduce ? undefined : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.8, ease, delay: 0.2 }}
          />
          {!reduce ? (
            <motion.circle
              r="4.5"
              fill="var(--color-brand)"
              animate={{
                cx: [40, 180, 300, 420, 520, 600],
                cy: [110, 55, 120, 60, 45, 90],
              }}
              transition={{
                duration: 7,
                repeat: Infinity,
                ease: "easeInOut",
                repeatDelay: 0.8,
              }}
            />
          ) : null}
        </svg>
      ) : null}
    </div>
  );
}
