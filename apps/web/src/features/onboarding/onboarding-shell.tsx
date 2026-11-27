"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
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
};

export function OnboardingShell({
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
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_50%_-8%,color-mix(in_srgb,var(--color-brand)_10%,transparent),transparent)]"
        aria-hidden
      />

      <header
        className="relative z-10 mx-auto flex w-full max-w-md items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 md:max-w-xl"
      >
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          {canBack ? (
            <button
              type="button"
              onClick={onBack}
              className="flex size-11 shrink-0 items-center justify-center rounded-full text-[var(--color-fg)] transition hover:bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
              aria-label="Back"
            >
              <ArrowLeft className="size-5" />
            </button>
          ) : (
            <span className="size-11 shrink-0" />
          )}
          <BrandLogo size={26} showName={false} link={false} />
        </div>
        <p className="shrink-0 text-[12px] font-medium text-[var(--color-fg-muted)]">
          {saving ? "Saving…" : (stepLabel ?? `${Math.round(progress * 100)}%`)}
        </p>
      </header>

      <div className="relative z-10 mx-auto mt-3 h-1 w-full max-w-md px-4 sm:mt-4 sm:px-6 md:max-w-xl">
        <div className="h-full overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)]">
          <motion.div
            className="h-full rounded-full bg-[var(--color-brand)]"
            initial={false}
            animate={{ width: `${Math.max(4, progress * 100)}%` }}
            transition={
              reduce ? { duration: 0 } : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
            }
          />
        </div>
      </div>

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-8 sm:px-6 sm:pt-10 md:max-w-xl">
        <motion.div
          key={title}
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="mb-6 sm:mb-8"
        >
          <h1 className="font-[family-name:var(--font-display)] text-[1.55rem] font-semibold leading-[1.15] tracking-[-0.03em] text-[var(--color-fg)] sm:text-[1.75rem]">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-2 text-[14px] leading-relaxed text-[var(--color-fg-muted)] sm:text-[15px]">
              {subtitle}
            </p>
          ) : null}
        </motion.div>

        <div className="flex flex-1 flex-col gap-5 sm:gap-6">{children}</div>
      </main>

      {footer ? (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[color-mix(in_srgb,var(--color-bg)_94%,transparent)] px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl sm:px-6">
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
    <Button
      type="button"
      size="lg"
      className="w-full"
      disabled={disabled || loading}
      onClick={onClick}
    >
      {loading ? "Saving…" : label}
    </Button>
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
      className={[
        "w-full rounded-[18px] px-5 py-4 text-left transition",
        "border border-transparent",
        selected
          ? "bg-[color-mix(in_srgb,var(--color-brand)_12%,var(--color-bg))] shadow-[0_0_0_1.5px_var(--color-brand)]"
          : "bg-[color-mix(in_srgb,var(--color-fg)_5%,var(--color-bg))] hover:bg-[color-mix(in_srgb,var(--color-fg)_8%,var(--color-bg))]",
      ].join(" ")}
    >
      <p className="text-[16px] font-medium tracking-[-0.01em] text-[var(--color-fg)]">
        {title}
      </p>
      {description ? (
        <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
          {description}
        </p>
      ) : null}
    </button>
  );
}
