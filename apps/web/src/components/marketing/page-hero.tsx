"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import Image from "next/image";
import { useRef, type ReactNode } from "react";

import { cn } from "@/lib/utils";

type PageHeroProps = {
  brand?: string;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  actions?: ReactNode;
  compact?: boolean;
  className?: string;
};

const ease = [0.22, 1, 0.36, 1] as const;

export function PageHero({
  brand,
  title,
  description,
  imageSrc,
  imageAlt,
  actions,
  compact = false,
  className,
}: PageHeroProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const imageY = useTransform(scrollYProgress, [0, 1], ["0%", "10%"]);
  const opacity = useTransform(scrollYProgress, [0, 0.9], [1, 0.55]);

  return (
    <section
      ref={ref}
      aria-label="Introduction"
      className={cn(
        "relative isolate overflow-hidden",
        compact
          ? "min-h-[min(72svh,640px)]"
          : "min-h-[min(100svh,880px)]",
        className,
      )}
    >
      <motion.div
        className="absolute inset-0 will-change-transform"
        style={reduce ? undefined : { y: imageY }}
      >
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      </motion.div>
      <div
        className="absolute inset-0 bg-gradient-to-t from-[var(--color-hero-scrim-strong)] via-[var(--color-hero-scrim-mid)] to-[var(--color-hero-scrim-soft)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-[radial-gradient(ellipse_at_bottom,color-mix(in_srgb,var(--color-brand)_22%,transparent),transparent_70%)]"
        aria-hidden
      />

      <motion.div
        className={cn(
          "relative z-10 mx-auto flex w-full max-w-[var(--container-lg)] flex-col justify-end px-[var(--space-page-x)] md:px-[var(--space-page-x-md)]",
          compact
            ? "min-h-[min(72svh,640px)] pb-[var(--space-12)] pt-[calc(var(--nav-height)+var(--space-4)+var(--space-8))]"
            : "min-h-[min(100svh,880px)] pb-[var(--space-16)] pt-[calc(var(--nav-height)+var(--space-4)+var(--space-10))] md:pb-[var(--space-20)]",
        )}
        style={reduce ? undefined : { opacity }}
      >
        <div className="flex max-w-[36rem] flex-col gap-[var(--space-5)]">
          {brand ? (
            <motion.p
              className="font-[family-name:var(--font-display)] text-[length:var(--text-3xl)] font-[number:var(--font-weight-semibold)] leading-[var(--leading-3xl)] tracking-tight text-[var(--color-inverse)] drop-shadow-[0_8px_24px_rgb(0_0_0/0.25)]"
              initial={reduce ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease }}
            >
              {brand}
            </motion.p>
          ) : null}
          <motion.h1
            className={cn(
              "text-[var(--color-inverse)] drop-shadow-[0_6px_18px_rgb(0_0_0/0.2)]",
              brand
                ? "text-[length:var(--text-xl)] font-[number:var(--font-weight-medium)] leading-[var(--leading-xl)] md:text-[length:var(--text-2xl)] md:leading-[var(--leading-2xl)]"
                : "font-[family-name:var(--font-display)] text-[length:var(--text-2xl)] font-[number:var(--font-weight-semibold)] leading-[var(--leading-2xl)] md:text-[length:var(--text-3xl)] md:leading-[var(--leading-3xl)]",
            )}
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08, ease }}
          >
            {title}
          </motion.h1>
          <motion.p
            className="max-w-[30rem] text-[length:var(--text-md)] leading-[var(--leading-md)] text-[var(--color-hero-muted)] md:text-[length:var(--text-lg)] md:leading-[var(--leading-lg)]"
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.16, ease }}
          >
            {description}
          </motion.p>
          {actions ? (
            <motion.div
              className="flex flex-col gap-[var(--space-3)] pt-[var(--space-2)] sm:flex-row sm:items-center"
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.24, ease }}
            >
              {actions}
            </motion.div>
          ) : null}
        </div>
      </motion.div>
    </section>
  );
}
