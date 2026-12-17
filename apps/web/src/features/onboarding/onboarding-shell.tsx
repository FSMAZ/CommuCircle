"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import type { ReactNode } from "react";

import { BrandLogo } from "@/components/brand-logo";

type OnboardingShellProps = {
  progress: number;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  canBack?: boolean;
  stepLabel?: string;
  children: ReactNode;
  footer?: ReactNode;
  saving?: boolean;
  /** Animated icon shown beside the step title. */
  icon?: LucideIcon;
};

export function OnboardingShell({
  icon: StepIcon,
  progress,
  title,
  subtitle,
  onBack,
  canBack,
  children,
  footer,
  saving,
  stepLabel,
}: OnboardingShellProps) {
  const reduce = useReducedMotion();

  return (
    <div className="relative flex min-h-svh flex-col bg-[var(--color-bg)]">
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden
      >
        <div className="absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_70%_100%_at_50%_0%,color-mix(in_srgb,var(--cc-color-2)_22%,transparent),transparent)]" />
        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-40 w-full text-[color-mix(in_srgb,var(--cc-color-3)_7%,transparent)]"
        >
          <path
            fill="currentColor"
            d="M0 200c200-70 420-90 640-40s460 110 800 20v140H0z"
          />
        </svg>
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-md items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 md:max-w-xl">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          {canBack ? (
            <button
              type="button"
              onClick={onBack}
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-bg-elevated)] text-[var(--cc-color-1)] ring-1 ring-[var(--color-border)] transition hover:-translate-x-0.5"
              aria-label="Back"
            >
              <ArrowLeft className="size-5" />
            </button>
          ) : (
            <span className="size-11 shrink-0" />
          )}
          <BrandLogo size={30} link={false} />
        </div>
        <p className="shrink-0 rounded-full bg-[color-mix(in_srgb,var(--cc-color-3)_10%,transparent)] px-3 py-1 text-[12px] font-semibold text-[var(--cc-color-1)]">
          {saving ? "Saving…" : (stepLabel ?? `${Math.round(progress * 100)}%`)}
        </p>
      </header>

      <div className="relative z-10 mx-auto mt-4 h-1.5 w-full max-w-md px-4 sm:mt-5 sm:px-6 md:max-w-xl">
        <div className="h-full overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--cc-color-1)_10%,transparent)]">
          <motion.div
            className="h-full rounded-full bg-[linear-gradient(90deg,var(--cc-color-2),var(--cc-color-3))]"
            initial={false}
            animate={{ width: `${Math.max(4, progress * 100)}%` }}
            transition={
              reduce
                ? { duration: 0 }
                : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
            }
          />
        </div>
      </div>

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-8 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-10 md:max-w-xl">
        <motion.div
          key={title}
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="mb-6 sm:mb-8"
        >
          {StepIcon ? (
            <div className="relative mb-4 grid size-14 place-items-center">
              {!reduce ? (
                <motion.span
                  aria-hidden
                  className="absolute inset-0 rounded-[20px] bg-[color-mix(in_srgb,var(--cc-color-2)_30%,transparent)]"
                  initial={{ scale: 0.8, opacity: 0.8 }}
                  animate={{ scale: 1.35, opacity: 0 }}
                  transition={{
                    duration: 2.2,
                    repeat: Infinity,
                    ease: "easeOut",
                  }}
                />
              ) : null}
              <motion.span
                initial={reduce ? false : { scale: 0.5, rotate: -12 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 280, damping: 15 }}
                className="relative grid size-14 place-items-center rounded-[20px] bg-[linear-gradient(145deg,var(--cc-color-3),var(--cc-color-1))] text-white shadow-[0_14px_28px_-12px_rgba(2,88,51,0.8)]"
              >
                <StepIcon className="size-6" strokeWidth={1.9} />
              </motion.span>
            </div>
          ) : null}
          <h1 className="font-[family-name:var(--font-display)] text-[1.7rem] leading-[1.1] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)] sm:text-[2rem]">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-fg-secondary)] sm:text-[15.5px]">
              {subtitle}
            </p>
          ) : null}
        </motion.div>

        <div className="flex flex-1 flex-col gap-5 sm:gap-6">{children}</div>
      </main>

      {footer ? (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-bg-elevated)_95%,transparent)] px-4 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] shadow-[0_-12px_30px_-22px_rgba(2,40,24,0.35)] backdrop-blur-xl sm:px-6">
          <div className="mx-auto w-full max-w-md md:max-w-xl">{footer}</div>
        </div>
      ) : null}
    </div>
  );
}

export function PrimaryContinue({
  label = "Continue",
  onClick,
  disabled,
  loading,
}: {
  label?: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  return (
    <button
      type="button"
      className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[var(--cc-color-3)] text-[15.5px] font-semibold text-white shadow-[0_14px_30px_-16px_rgba(0,158,70,0.8)] transition-colors hover:bg-[var(--cc-color-1)] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
      disabled={disabled || loading}
      onClick={onClick}
    >
      {loading ? "Saving…" : label}
      {loading ? null : <ArrowRight className="size-4" />}
    </button>
  );
}

export function ChoiceCard({
  selected,
  title,
  description,
  onClick,
}: {
  selected: boolean;
  title: string;
  description?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={[
        "relative w-full rounded-[20px] py-4 pr-12 pl-5 text-left transition",
        selected
          ? "bg-[color-mix(in_srgb,var(--cc-color-3)_9%,var(--color-bg-elevated))] shadow-[0_0_0_2px_var(--cc-color-3),0_16px_30px_-22px_rgba(2,40,24,0.6)]"
          : "bg-[var(--color-bg-elevated)] ring-1 ring-[var(--color-border)] hover:-translate-y-px hover:ring-[color-mix(in_srgb,var(--cc-color-3)_40%,transparent)]",
      ].join(" ")}
    >
      <p className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--cc-color-1)]">
        {title}
      </p>
      {description ? (
        <p className="mt-1 text-[13.5px] text-[var(--color-fg-muted)]">
          {description}
        </p>
      ) : null}
      <span
        className={[
          "absolute top-1/2 right-4 grid size-6 -translate-y-1/2 place-items-center rounded-full transition",
          selected
            ? "bg-[var(--cc-color-3)] text-white"
            : "ring-2 ring-[var(--color-border-strong)]",
        ].join(" ")}
        aria-hidden
      >
        {selected ? <Check className="size-3.5" strokeWidth={3} /> : null}
      </span>
    </button>
  );
}
