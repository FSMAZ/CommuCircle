"use client";

import { cn } from "./cn";

type BadgeProps = {
  children: React.ReactNode;
  tone?: "accent" | "success" | "danger" | "muted";
  className?: string;
};

const tones = {
  accent: "bg-[var(--ml-accent)]/15 text-[var(--ml-accent)]",
  success: "bg-[var(--ml-success)]/15 text-[var(--ml-success)]",
  danger: "bg-[var(--ml-danger)]/15 text-[var(--ml-danger)]",
  muted: "bg-white/8 text-white/60",
};

export function Badge({ children, tone = "muted", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium tracking-wide",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
