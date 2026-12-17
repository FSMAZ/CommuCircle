"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/** Title block at the top of a dashboard panel. */
export function PanelHeader({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        {eyebrow ? (
          <p className="text-[11.5px] font-semibold tracking-[0.14em] text-[var(--cc-color-3)] uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="mt-1 font-[family-name:var(--font-display)] text-[1.45rem] leading-tight font-extrabold tracking-[-0.02em] text-[var(--cc-color-1)]">
          {title}
        </h2>
        {description ? (
          <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--color-fg-secondary)]">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

/** Small uppercase label above a list. */
export function SectionLabel({
  icon: Icon,
  children,
  action,
}: {
  icon?: LucideIcon;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-2">
      <p className="flex items-center gap-2 text-[12.5px] font-semibold tracking-[0.1em] text-[var(--color-fg-muted)] uppercase">
        {Icon ? <Icon className="size-3.5 text-[var(--cc-color-3)]" /> : null}
        {children}
      </p>
      {action}
    </div>
  );
}

/** White card with a hairline ring. */
export function SoftCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[20px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_14px_34px_-26px_rgba(2,40,24,0.45)] ring-1 ring-[var(--color-border)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** One row in a list: avatar/icon, two lines, chevron. Renders a link or button. */
export function ListRow({
  leading,
  title,
  subtitle,
  trailing,
  href,
  onClick,
  index = 0,
}: {
  leading: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  href?: string;
  onClick?: () => void;
  index?: number;
}) {
  const reduce = useReducedMotion();
  const inner = (
    <>
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14.5px] font-semibold text-[var(--color-fg)]">
          {title}
        </span>
        {subtitle ? (
          <span className="mt-0.5 block truncate text-[12.5px] text-[var(--color-fg-muted)]">
            {subtitle}
          </span>
        ) : null}
      </span>
      {trailing ?? (
        <ChevronRight className="size-4 shrink-0 text-[var(--color-fg-muted)] transition-transform group-hover:translate-x-0.5" />
      )}
    </>
  );
  const cls =
    "group flex w-full items-center gap-3 rounded-[18px] bg-[var(--color-bg-elevated)] px-3.5 py-3 text-left ring-1 ring-[var(--color-border)] transition hover:-translate-y-px hover:shadow-[0_14px_30px_-22px_rgba(2,40,24,0.5)] hover:ring-[color-mix(in_srgb,var(--cc-color-3)_35%,transparent)]";
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.05 + index * 0.05, ease }}
    >
      {href ? (
        <Link href={href} className={cls}>
          {inner}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={cls}>
          {inner}
        </button>
      ) : (
        <div className={cls}>{inner}</div>
      )}
    </motion.div>
  );
}

/** Round avatar with initials. */
export function Initials({
  name,
  tone = "green",
  size = "md",
}: {
  name: string;
  tone?: "green" | "light" | "dark";
  size?: "sm" | "md";
}) {
  const letters =
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "?";
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-[family-name:var(--font-display)] font-bold",
        size === "sm" ? "size-9 text-[13px]" : "size-11 text-[15px]",
        tone === "green" && "bg-[var(--cc-color-3)] text-white",
        tone === "dark" && "bg-[var(--cc-color-1)] text-white",
        tone === "light" &&
          "bg-[color-mix(in_srgb,var(--cc-color-2)_28%,transparent)] text-[var(--cc-color-1)]",
      )}
      aria-hidden
    >
      {letters}
    </span>
  );
}

/** Icon in a tinted circle. */
export function IconBubble({
  icon: Icon,
  tone = "light",
  className,
}: {
  icon: LucideIcon;
  tone?: "light" | "dark" | "white";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-2xl",
        tone === "light" &&
          "bg-[color-mix(in_srgb,var(--cc-color-3)_12%,transparent)] text-[var(--cc-color-3)]",
        tone === "dark" && "bg-[var(--cc-color-1)] text-white",
        tone === "white" && "bg-white text-[var(--cc-color-3)]",
        className,
      )}
    >
      <Icon className="size-5" />
    </span>
  );
}

/** Friendly empty state with a floating icon. */
export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="flex flex-col items-center rounded-[24px] border border-dashed border-[var(--color-border-strong)] px-6 py-10 text-center">
      <motion.span
        className="relative grid size-16 place-items-center rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)] text-[var(--cc-color-3)]"
        animate={reduce ? undefined : { y: [0, -5, 0] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
      >
        <span className="absolute inset-0 animate-ping rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_18%,transparent)] [animation-duration:2.6s]" />
        <Icon className="relative size-7" />
      </motion.span>
      <p className="mt-4 font-[family-name:var(--font-display)] text-[18px] font-bold text-[var(--cc-color-1)]">
        {title}
      </p>
      <p className="mt-1.5 max-w-xs text-[14px] leading-relaxed text-[var(--color-fg-secondary)]">
        {body}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/** Primary pill button styles, for links or buttons. */
export const pillPrimary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--cc-color-3)] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[var(--cc-color-1)] disabled:opacity-60";
export const pillSecondary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--color-bg-elevated)] px-6 text-[15px] font-semibold text-[var(--cc-color-1)] ring-1 ring-[var(--color-border-strong)] transition-colors hover:bg-[var(--color-bg-muted)]";
