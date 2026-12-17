"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { BrandLogo } from "@/components/brand-logo";
import { AuthParticles } from "@/components/auth/auth-particles";
import { APP_NAME } from "@/constants/app";
import { routes } from "@/constants/routes";

const ease = [0.22, 1, 0.36, 1] as const;

type AuthAside = {
  image: string;
  alt: string;
  quote: string;
  points: string[];
};

const defaultAside: AuthAside = {
  image: "/images/landing/cc-real-backseat.jpg",
  alt: "Colleagues sharing a car on the way to work",
  quote:
    "Same road, same time, same faces. The commute gets easier when it's shared.",
  points: [
    "Free to join",
    "Every Captain checked before they drive",
    "You choose who you ride with",
  ],
};

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  /** Stronger stage for sign-in / sign-up: adds the photo panel on desktop. */
  premium?: boolean;
  aside?: AuthAside;
  /** Animated badge above the title; centres the step in a card. */
  hero?: ReactNode;
};

export function AuthShell({
  title,
  subtitle,
  children,
  premium = false,
  aside = defaultAside,
  hero,
}: AuthShellProps) {
  const reduce = useReducedMotion();

  return (
    <div className="relative flex min-h-svh bg-[var(--color-bg)]">
      {premium ? <AuthPhoto aside={aside} reduce={Boolean(reduce)} /> : null}

      <div className="relative flex min-h-svh min-w-0 flex-1 flex-col overflow-x-hidden">
        <AuthAtmosphere reduce={Boolean(reduce)} premium={premium} />

        <header className="relative z-20 flex min-h-12 items-center justify-between gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8">
          <Link
            href={routes.home}
            aria-label="Back to home"
            className="group inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-fg)]"
          >
            <span className="flex size-10 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] transition-transform duration-300 group-hover:-translate-x-0.5">
              <ArrowLeft className="size-4" aria-hidden />
            </span>
            <span className="hidden sm:inline">Back to home</span>
          </Link>
          <Link
            href={routes.home}
            aria-label={`${APP_NAME} home`}
            className={premium ? "lg:hidden" : ""}
          >
            <BrandLogo size={30} link={false} />
          </Link>
        </header>

        <main
          id="main-content"
          className="short:py-3 relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-10"
        >
          <motion.div
            className={[
              "flex w-full max-w-[22.5rem] flex-col sm:max-w-[25rem] md:max-w-[27rem]",
              hero && !premium
                ? "short:py-5 rounded-[30px] bg-[var(--color-bg-elevated)] px-5 py-8 text-center shadow-[0_30px_70px_-40px_rgba(2,88,51,0.5)] ring-1 ring-[var(--color-border)] sm:px-9 sm:py-10"
                : premium
                  ? "rounded-[28px] bg-[var(--color-bg-elevated)] px-5 py-7 shadow-[0_30px_70px_-40px_rgba(2,88,51,0.45)] ring-1 ring-[var(--color-border)] sm:px-8 sm:py-9 lg:bg-transparent lg:px-2 lg:shadow-none lg:ring-0"
                  : "",
            ].join(" ")}
            initial={reduce ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease }}
          >
            {hero ? (
              <div className="short:-my-3 short:scale-[0.8] mb-5">{hero}</div>
            ) : null}
            <motion.h1
              className={`${hero ? "short:text-[1.7rem] text-[1.7rem] sm:text-[2rem]" : "text-[1.9rem] sm:text-[2.4rem]"} font-[family-name:var(--font-display)] leading-[1.1] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]`}
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: reduce ? 0 : 0.12, ease }}
            >
              {title}
            </motion.h1>

            <motion.p
              className={`${hero ? "mx-auto" : ""} mt-3 max-w-[24rem] text-[15px] leading-relaxed text-[var(--color-fg-secondary)] sm:text-[16px]`}
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: reduce ? 0 : 0.2, ease }}
            >
              {subtitle}
            </motion.p>

            <motion.div
              className={`${hero ? "short:mt-5 mt-7 text-left" : "mt-8"} w-full`}
              initial={reduce ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: reduce ? 0 : 0.28, ease }}
            >
              {children}
            </motion.div>
          </motion.div>
        </main>
      </div>
    </div>
  );
}

/** Desktop-only photo panel with a curved inner edge. */
function AuthPhoto({ aside, reduce }: { aside: AuthAside; reduce: boolean }) {
  return (
    <aside className="sticky top-0 hidden h-svh w-[44%] max-w-[46rem] shrink-0 lg:block">
      <div className="absolute inset-0 overflow-hidden rounded-r-[5rem] bg-[var(--cc-color-1)]">
        <motion.div
          className="absolute inset-0"
          initial={reduce ? false : { scale: 1.08 }}
          animate={{ scale: 1 }}
          transition={{ duration: 2.2, ease }}
        >
          <Image
            src={aside.image}
            alt={aside.alt}
            fill
            priority
            sizes="44vw"
            className="object-cover"
          />
        </motion.div>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(2,88,51,0.55)_0%,rgba(2,88,51,0)_30%,rgba(2,40,24,0.15)_50%,rgba(2,40,24,0.92)_100%)]" />

        <Link
          href={routes.home}
          aria-label={`${APP_NAME} home`}
          className="absolute top-8 left-10 inline-flex items-center rounded-full bg-white/95 px-4 py-2 shadow-lg"
        >
          <BrandLogo size={34} link={false} />
        </Link>

        <motion.div
          className="absolute inset-x-10 bottom-10 text-white xl:inset-x-14 xl:bottom-14"
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4, ease }}
        >
          <p className="max-w-md font-[family-name:var(--font-display)] text-[clamp(1.5rem,2.2vw,2.1rem)] leading-[1.15] font-extrabold">
            {aside.quote}
          </p>
          <ul className="mt-6 space-y-2.5">
            {aside.points.map((p) => (
              <li
                key={p}
                className="flex items-center gap-3 text-[15px] text-white/85"
              >
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[var(--cc-color-2)] text-[var(--cc-color-1)]">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </aside>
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
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden
    >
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
          <div className="absolute top-[18%] -left-24 size-[20rem] rounded-full bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] blur-3xl" />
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
              initial={{ cx: 40, cy: 110 }}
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
