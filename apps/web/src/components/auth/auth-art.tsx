"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * The animated badge that sits above a focused auth step (verify email,
 * forgot password). Soft rings breathe behind it, the icon pops in, and a
 * small check or spark lands on its corner.
 */
export function AuthIconHero({
  icon: Icon,
  corner: Corner,
}: {
  icon: LucideIcon;
  corner?: LucideIcon;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="relative mx-auto grid size-[112px] place-items-center">
      {!reduce
        ? [0, 1].map((i) => (
            <motion.span
              key={i}
              aria-hidden
              className="absolute inset-0 rounded-full border border-[color-mix(in_srgb,var(--cc-color-3)_35%,transparent)]"
              initial={{ scale: 0.7, opacity: 0.7 }}
              animate={{ scale: 1.25, opacity: 0 }}
              transition={{
                duration: 2.4,
                repeat: Infinity,
                delay: i * 1.2,
                ease: "easeOut",
              }}
            />
          ))
        : null}
      <span
        aria-hidden
        className="absolute inset-3 rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)]"
      />
      <motion.span
        initial={reduce ? false : { scale: 0.4, rotate: -14, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.1 }}
        className="relative grid size-[68px] place-items-center rounded-[22px] bg-[linear-gradient(145deg,var(--cc-color-3),var(--cc-color-1))] text-white shadow-[0_18px_34px_-14px_rgba(2,88,51,0.85)]"
      >
        <Icon className="size-8" strokeWidth={1.8} />
        {Corner ? (
          <motion.span
            initial={reduce ? false : { scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 420,
              damping: 14,
              delay: 0.55,
            }}
            className="absolute -right-2.5 -bottom-2.5 grid size-8 place-items-center rounded-full bg-[var(--cc-color-2)] text-[var(--cc-color-1)] ring-4 ring-[var(--color-bg)]"
          >
            <Corner className="size-4" strokeWidth={2.6} />
          </motion.span>
        ) : null}
      </motion.span>
      {!reduce ? (
        <>
          <motion.span
            aria-hidden
            className="absolute top-2 left-1 size-2 rounded-full bg-[var(--cc-color-2)]"
            animate={{ y: [0, -6, 0], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.span
            aria-hidden
            className="absolute right-0 bottom-6 size-1.5 rounded-full bg-[var(--cc-color-3)]"
            animate={{ y: [0, 5, 0], opacity: [0.4, 1, 0.4] }}
            transition={{
              duration: 3.2,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 0.6,
            }}
          />
        </>
      ) : null}
    </div>
  );
}

/**
 * Six boxes for a one-time code. A single real input sits on top, so paste,
 * autofill (`one-time-code`) and screen readers all behave as normal.
 */
export function OtpBoxes({
  id,
  name,
  value,
  onChange,
  length = 6,
  disabled,
  invalid,
}: {
  id: string;
  name: string;
  value: string;
  onChange: (next: string) => void;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
}) {
  const reduce = useReducedMotion();
  const [focused, setFocused] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const active = Math.min(value.length, length - 1);

  return (
    <div className="relative">
      <input
        ref={ref}
        id={id}
        name={name}
        value={value}
        onChange={(e) =>
          onChange(e.target.value.replace(/\D/g, "").slice(0, length))
        }
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={length}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        className="absolute inset-0 z-10 w-full cursor-text opacity-0"
      />
      <div aria-hidden className="grid grid-cols-6 gap-2 sm:gap-2.5">
        {Array.from({ length }, (_, i) => {
          const digit = value[i] ?? "";
          const isActive = focused && i === active;
          return (
            <motion.span
              key={i}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.15 + i * 0.05, ease }}
              className={[
                "relative grid aspect-[5/6] place-items-center rounded-[14px] font-[family-name:var(--font-display)] text-[1.45rem] font-bold text-[var(--cc-color-1)] tabular-nums transition-all duration-200",
                invalid
                  ? "bg-[color-mix(in_srgb,var(--color-danger)_6%,var(--color-bg-elevated))] ring-2 ring-[color-mix(in_srgb,var(--color-danger)_55%,transparent)]"
                  : isActive
                    ? "-translate-y-0.5 bg-[var(--color-bg-elevated)] shadow-[0_10px_24px_-14px_rgba(0,158,70,0.8)] ring-2 ring-[var(--cc-color-3)]"
                    : digit
                      ? "bg-[color-mix(in_srgb,var(--cc-color-2)_14%,var(--color-bg-elevated))] ring-1 ring-[color-mix(in_srgb,var(--cc-color-3)_40%,transparent)]"
                      : "bg-[var(--color-bg-elevated)] ring-1 ring-[var(--color-border-strong)]",
              ].join(" ")}
            >
              {digit}
              {isActive && !digit ? (
                <span className="absolute h-6 w-0.5 animate-pulse rounded-full bg-[var(--cc-color-3)]" />
              ) : null}
            </motion.span>
          );
        })}
      </div>
    </div>
  );
}

/** Counts down before "Resend" unlocks, so people don't hammer the button. */
export function useCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (left <= 0) return;
    const t = window.setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [left]);
  return {
    left,
    label: `00:${String(Math.max(left, 0)).padStart(2, "0")}`,
    restart: () => setLeft(seconds),
  };
}

export const authPill =
  "group inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[var(--cc-color-3)] text-[15.5px] font-semibold text-white shadow-[0_16px_34px_-16px_rgba(0,158,70,0.95)] transition-colors hover:bg-[var(--cc-color-1)] disabled:cursor-not-allowed disabled:opacity-60";
