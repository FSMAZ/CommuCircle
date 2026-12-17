"use client";

import { motion, useReducedMotion } from "framer-motion";

import { AuthParticles } from "@/components/auth/auth-particles";

const ease = [0.22, 1, 0.36, 1] as const;

/** Soft paper stage used by app dashboards (matches auth premium feel). */
export function PremiumAtmosphere({ dense = false }: { dense?: boolean }) {
  const reduce = useReducedMotion();

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_95%_58%_at_50%_-10%,color-mix(in_srgb,var(--color-brand)_16%,transparent),transparent_72%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_8%_92%,color-mix(in_srgb,var(--color-brand)_10%,transparent),transparent_44%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_94%_14%,color-mix(in_srgb,var(--cc-color-2)_11%,transparent),transparent_40%)]" />

      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      <div className="absolute top-[16%] -left-28 size-[22rem] rounded-full bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] blur-3xl" />
      <div className="absolute -right-24 bottom-[10%] size-[24rem] rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_11%,transparent)] blur-3xl" />

      {!reduce ? <AuthParticles enabled /> : null}

      {!dense ? (
        <svg
          className="absolute inset-x-0 top-[10%] mx-auto h-44 w-[min(94%,40rem)] opacity-[0.18]"
          viewBox="0 0 640 160"
          fill="none"
        >
          <motion.path
            d="M48 118 C 170 28, 290 148, 410 58 S 560 36, 592 96"
            stroke="var(--color-brand)"
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={reduce ? undefined : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.7, ease, delay: 0.15 }}
          />
          <motion.circle
            cx="48"
            cy="118"
            r="5"
            fill="var(--color-brand)"
            initial={reduce ? false : { scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.4, ease }}
          />
          <motion.circle
            cx="592"
            cy="96"
            r="5"
            fill="var(--cc-color-2)"
            initial={reduce ? false : { scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 1.2, duration: 0.4, ease }}
          />
          {!reduce ? (
            <motion.circle
              r="4"
              fill="var(--color-brand)"
              initial={{ cx: 48, cy: 118 }}
              animate={{
                cx: [48, 170, 290, 410, 500, 592],
                cy: [118, 55, 120, 58, 42, 96],
              }}
              transition={{
                duration: 8,
                repeat: Infinity,
                ease: "easeInOut",
                repeatDelay: 0.6,
              }}
            />
          ) : null}
        </svg>
      ) : null}
    </div>
  );
}
