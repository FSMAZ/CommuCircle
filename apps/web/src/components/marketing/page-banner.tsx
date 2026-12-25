"use client";

import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import type { ReactNode } from "react";

import { Wrap } from "@/components/marketing/screen";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/* A few hand-drawn curves so neighbouring pages don't share the same line. */
const curves = {
  dip: "M0 40 C 300 130, 700 130, 1000 80 S 1320 20, 1440 30",
  rise: "M0 30 C 240 20, 520 120, 860 110 S 1300 40, 1440 60",
  wave: "M0 70 C 320 140, 640 30, 960 70 S 1320 130, 1440 50",
  hill: "M0 90 C 280 30, 560 30, 820 80 S 1240 140, 1440 60",
} as const;

export type BannerCurve = keyof typeof curves;

/**
 * The page banner used across the redesign: a cream title block on the left,
 * a photo bleeding in from the right, and a dotted curve with a card sitting
 * on it. On phones the photo drops below the title.
 */
export function PageBanner({
  title,
  lead,
  eyebrow,
  image,
  imageAlt,
  imageClassName,
  curve = "dip",
  children,
  note,
  roomy = false,
}: {
  title: ReactNode;
  lead: ReactNode;
  eyebrow?: ReactNode;
  image: string;
  imageAlt: string;
  /** object-position classes for the photo */
  imageClassName?: string;
  curve?: BannerCurve;
  /** The card that sits on the curve. */
  children?: ReactNode;
  note?: ReactNode;
  /** More room above the photo on phones, for a label over the title. */
  roomy?: boolean;
}) {
  const reduce = useReducedMotion();
  const d = curves[curve];

  return (
    <section
      data-snap-section
      className="relative flex flex-col overflow-hidden bg-[var(--color-bg)] lg:min-h-svh"
    >
      <div
        className={cn(
          "relative isolate flex-1 lg:flex lg:min-h-0 lg:flex-col lg:justify-center",
          children ? "min-h-[37rem] md:min-h-[36rem]" : "min-h-[32rem]",
          roomy && "min-h-[41rem]",
        )}
      >
        <motion.div
          className={cn(
            "absolute inset-x-0 bottom-0 -z-10 overflow-hidden md:top-[17rem] lg:top-0 lg:left-auto lg:w-[70%]",
            roomy ? "top-[17rem]" : "top-[15.5rem]",
          )}
          initial={reduce ? false : { opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.4, ease }}
        >
          <Image
            src={image}
            alt={imageAlt}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 70vw"
            className={cn(
              "object-cover motion-safe:animate-[cc-kenburns_30s_ease-in-out_infinite_alternate]",
              imageClassName,
            )}
          />
        </motion.div>
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,var(--color-bg)_0%,var(--color-bg)_42%,transparent_56%)] lg:bg-[linear-gradient(90deg,var(--color-bg)_0%,var(--color-bg)_30%,color-mix(in_srgb,var(--color-bg)_70%,transparent)_44%,transparent_64%)]"
        />

        <Wrap
          className={cn(
            "short:pt-[calc(4.5rem+1.5rem)] pt-[calc(4rem+3.5rem+env(safe-area-inset-top))] md:pt-[calc(4.5rem+4rem)] lg:pt-[calc(4.5rem+2rem)]",
            children ? "short:pb-24 lg:pb-28" : "short:pb-20 lg:pb-24",
          )}
        >
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15, ease }}
            className="max-w-md md:max-w-xl lg:max-w-md"
          >
            {eyebrow ? (
              <p className="mb-3 text-[14px] font-semibold text-[var(--cc-color-3)]">
                {eyebrow}
              </p>
            ) : null}
            <h1 className="short:text-[2.75rem] font-[family-name:var(--font-display)] text-[clamp(2.4rem,5vw,3.6rem)] leading-[1.04] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
              {title}
            </h1>
            <p className="short:mt-3 mt-4 max-w-sm text-[17px] leading-relaxed text-[var(--color-fg-secondary)] md:max-w-lg md:text-[18px] lg:max-w-sm">
              {lead}
            </p>
          </motion.div>
        </Wrap>
      </div>

      <div className="relative -mt-16 md:-mt-24 lg:-mt-28">
        <div
          aria-hidden
          className="absolute inset-x-0 top-[3.9rem] bottom-0 bg-[var(--color-bg)] md:top-[5.9rem] lg:top-[6.9rem]"
        />
        <svg
          aria-hidden
          viewBox="0 0 1440 140"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-0 h-16 w-full md:h-24 lg:h-28"
        >
          <path d={`${d} V140 H0 Z`} fill="var(--color-bg)" />
          <motion.path
            d={d}
            fill="none"
            stroke="var(--cc-color-2)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="2 12"
            vectorEffect="non-scaling-stroke"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2, delay: 0.6, ease: "easeInOut" }}
          />
        </svg>

        <Wrap
          className={cn(
            "relative",
            children
              ? "short:pt-16 short:pb-8 pt-14 pb-12 md:pt-20 lg:pt-20 lg:pb-12"
              : "pt-12 pb-6 md:pt-16",
          )}
        >
          {children ? (
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.5, ease }}
            >
              {children}
              {note ? (
                <p className="mt-3 px-2 text-[13px] text-[var(--color-fg-muted)]">
                  {note}
                </p>
              ) : null}
            </motion.div>
          ) : null}
        </Wrap>
      </div>
    </section>
  );
}

/** Three or four quick facts laid out on the banner curve. */
export function BannerFacts({
  items,
}: {
  items: readonly {
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    body: string;
    href?: string;
  }[];
}) {
  return (
    <ul
      className={cn(
        "grid gap-3 md:gap-4",
        items.length === 4 ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-3",
      )}
    >
      {items.map((item) => {
        const inner = (
          <>
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--cc-color-1)] text-white transition-colors group-hover:bg-[var(--cc-color-3)]">
              <item.icon className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-[family-name:var(--font-display)] text-[16.5px] font-bold text-[var(--cc-color-1)]">
                {item.title}
              </span>
              <span className="short:text-[13px] mt-0.5 block text-[14px] leading-snug text-[var(--color-fg-secondary)]">
                {item.body}
              </span>
            </span>
          </>
        );
        const cls =
          "group short:p-4 flex h-full items-start gap-3.5 rounded-[1.5rem] bg-[var(--color-bg-elevated)] p-5 shadow-[0_24px_50px_-30px_rgba(2,88,51,0.45)] ring-1 ring-[var(--color-border)] transition-transform";
        return (
          <li key={item.title}>
            {item.href ? (
              <a href={item.href} className={cn(cls, "hover:-translate-y-1")}>
                {inner}
              </a>
            ) : (
              <div className={cls}>{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
