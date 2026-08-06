"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import { APP_NAME } from "@/constants/app";

type OnboardingShellProps = {
  progress: number;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  canBack?: boolean;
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
}: OnboardingShellProps) {
  const reduce = useReducedMotion();

  return (
    <div className="relative flex min-h-svh flex-col bg-[var(--color-bg)]">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_50%_-8%,color-mix(in_srgb,var(--color-brand)_10%,transparent),transparent)]"
        aria-hidden
      />

      <header className="relative z-10 mx-auto flex w-full max-w-md items-center justify-between px-6 pt-6">
        <div className="flex items-center gap-3">
          {canBack ? (
            <button
              type="button"
              onClick={onBack}
              className="flex size-10 items-center justify-center rounded-full text-[var(--color-fg)] transition hover:bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
              aria-label="Back"
            >
              <ArrowLeft className="size-5" />
            </button>
          ) : (
            <span className="size-10" />
          )}
          <p className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-tight text-[var(--color-fg)]">
            {APP_NAME}
          </p>
        </div>
        <p className="text-[12px] text-[var(--color-fg-muted)]">
          {saving ? "Saving…" : `${Math.round(progress * 100)}%`}
        </p>
      </header>

      <div className="relative z-10 mx-auto mt-4 h-1 w-full max-w-md px-6">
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

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-8 pt-10">
        <motion.div
          key={title}
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="mb-8"
        >
          <h1 className="font-[family-name:var(--font-display)] text-[1.75rem] font-semibold leading-[1.15] tracking-[-0.03em] text-[var(--color-fg)]">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-fg-muted)]">
              {subtitle}
            </p>
          ) : null}
        </motion.div>

        <div className="flex flex-1 flex-col">{children}</div>

        {footer ? <div className="mt-8">{footer}</div> : null}
      </main>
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
