"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Leaf, ShieldCheck, Users, Wallet } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { appTab, routes } from "@/constants/routes";

const ease = [0.22, 1, 0.36, 1] as const;

const perks = [
  {
    icon: ShieldCheck,
    title: "Safe rides",
    body: "Phone and email checked first",
  },
  {
    icon: Users,
    title: "Trusted community",
    body: "Your office, campus or block",
  },
  {
    icon: Wallet,
    title: "Affordable travel",
    body: "Split the petrol, every week",
  },
  { icon: Leaf, title: "Greener city", body: "One car where there were three" },
] as const;

/** Hand-drawn style underline, deliberately a little uneven. */
function Scribble({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  return (
    <svg
      viewBox="0 0 220 18"
      fill="none"
      aria-hidden
      className={className}
      preserveAspectRatio="none"
    >
      <motion.path
        d="M3 12.5C38 6.5 82 4.2 121 5.4c30 .9 58 3.6 95 8.1M58 14.8c34-3.2 71-3.4 108-1"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.1, delay: 0.55, ease }}
      />
    </svg>
  );
}

export function HomeHero() {
  const reduce = useReducedMotion();
  const fadeUp = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.65, delay, ease },
        };

  return (
    <section
      data-snap-section
      className="relative isolate flex min-h-svh flex-col overflow-hidden bg-[var(--cc-color-1)]"
    >
      {/* Photo + green wash */}
      <motion.div
        className="absolute inset-0 -z-10"
        initial={reduce ? false : { scale: 1.06 }}
        animate={{ scale: 1 }}
        transition={{ duration: 1.6, ease }}
      >
        <Image
          src="/images/landing/cc-real-highway.jpg"
          alt="Morning traffic on a long city highway, seen from above"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[70%_center] motion-safe:animate-[cc-kenburns_26s_ease-in-out_infinite_alternate]"
        />
      </motion.div>
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--cc-color-1)_70%,transparent)_0%,color-mix(in_srgb,var(--cc-color-1)_92%,transparent)_60%,var(--cc-color-1)_100%)] md:bg-[linear-gradient(95deg,var(--cc-color-1)_0%,color-mix(in_srgb,var(--cc-color-1)_88%,transparent)_34%,color-mix(in_srgb,var(--cc-color-1)_35%,transparent)_62%,transparent_85%)]"
      />

      <div className="short:pb-3 short:pt-[calc(4.5rem+1rem)] flex flex-1 items-center pt-[calc(6rem+env(safe-area-inset-top))] pb-10 md:pt-[calc(7rem+env(safe-area-inset-top))] lg:pt-[calc(4.5rem+2rem)] lg:pb-6">
        <div className="mx-auto w-full max-w-[var(--container-lg)] px-[var(--space-page-x)] md:px-[var(--space-page-x-md)]">
          <div className="max-w-xl text-white">
            <motion.p
              {...fadeUp(0)}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[13px] font-medium backdrop-blur-sm"
            >
              <span
                className="size-1.5 rounded-full bg-[var(--cc-color-2)]"
                aria-hidden
              />
              Now live across Pakistan
            </motion.p>

            <motion.h1
              {...fadeUp(0.06)}
              className="short:mt-4 short:text-[3.1rem] mt-5 font-[family-name:var(--font-display)] text-[clamp(2.5rem,6.4vw,4.4rem)] leading-[1.04] font-extrabold tracking-[-0.03em]"
            >
              Move together.
              <br />
              Travel{" "}
              <span className="relative inline-block whitespace-nowrap">
                better.
                <Scribble className="absolute -bottom-2 left-0 h-3 w-full text-[var(--cc-color-2)] md:-bottom-3 md:h-4" />
              </span>
            </motion.h1>

            <motion.p
              {...fadeUp(0.14)}
              className="short:mt-4 short:text-base mt-6 max-w-lg text-[17px] leading-relaxed text-white/85 md:text-lg"
            >
              Someone on your street leaves for work when you do. You&apos;ve
              probably never met. CommuCircle puts you in the same car, and the
              petrol bill gets split down the middle.
            </motion.p>

            <motion.div
              {...fadeUp(0.22)}
              className="short:mt-5 mt-8 flex flex-wrap items-center gap-3"
            >
              <Link
                href={appTab("find")}
                className="group inline-flex h-12 items-center gap-2 rounded-full bg-[var(--cc-color-3)] px-6 text-[15px] font-semibold text-white shadow-[0_10px_30px_-10px_rgba(0,158,70,0.8)] transition hover:bg-[var(--cc-color-2)]"
              >
                Find a ride
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href={appTab("driver")}
                className="inline-flex h-12 items-center rounded-full border border-white/70 bg-white px-6 text-[15px] font-semibold text-[var(--cc-color-1)] transition hover:bg-white/90"
              >
                Share a ride
              </Link>
            </motion.div>

            <motion.p
              {...fadeUp(0.3)}
              className="short:mt-3 mt-5 text-sm text-white/65"
            >
              Free to join. Already have an account?{" "}
              <Link
                href={routes.signIn}
                className="font-medium text-white underline-offset-4 hover:underline"
              >
                Sign in
              </Link>
            </motion.p>
          </div>
        </div>
      </div>

      {/* Perk strip sitting on the wave, still inside the first screen */}
      <div className="short:pb-5 relative pb-6 md:pb-8">
        <svg
          aria-hidden
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-[70%] w-full"
        >
          <path
            d="M0 70c160-38 330-60 520-40 210 22 330 82 560 78 150-3 260-34 360-62v114H0Z"
            fill="color-mix(in srgb, var(--cc-color-2) 55%, transparent)"
          />
          <path
            d="M0 96c190-44 380-58 590-30 190 25 320 66 520 58 140-6 240-28 330-50v86H0Z"
            fill="var(--color-bg)"
          />
        </svg>
        <div className="relative mx-auto w-full max-w-[var(--container-lg)] px-[var(--space-page-x)] md:px-[var(--space-page-x-md)]">
          <motion.ul
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4, ease }}
            className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-border)] shadow-[0_24px_60px_-30px_rgba(2,88,51,0.35)] lg:grid-cols-4"
          >
            {perks.map(({ icon: Icon, title, body }) => (
              <li
                key={title}
                className="short:p-4 flex items-start gap-3 bg-[var(--color-bg-elevated)] p-4 md:p-5"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[color-mix(in_srgb,var(--cc-color-2)_18%,white)] text-[var(--cc-color-1)]">
                  <Icon className="size-5" strokeWidth={1.8} />
                </span>
                <div>
                  <p className="text-[15px] font-semibold text-[var(--color-fg)]">
                    {title}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-snug text-[var(--color-fg-muted)]">
                    {body}
                  </p>
                </div>
              </li>
            ))}
          </motion.ul>
        </div>
      </div>
    </section>
  );
}
