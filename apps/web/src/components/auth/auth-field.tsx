"use client";

import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

/** Apple-quiet field: soft fill, no chrome, tall touch. */
export function AuthInput({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-14 w-full rounded-[14px] border-0 bg-[color-mix(in_srgb,var(--color-fg)_5%,var(--color-bg))] px-4",
        "font-[family-name:var(--font-sans)] text-[17px] leading-none text-[var(--color-fg)]",
        "placeholder:text-[color-mix(in_srgb,var(--color-fg)_35%,transparent)]",
        "outline-none transition-[box-shadow,background-color,transform] duration-200",
        "focus:translate-y-[-1px] focus:bg-[color-mix(in_srgb,var(--color-fg)_6.5%,var(--color-bg))] focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-brand)_18%,transparent)]",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function AuthLabel({
  className,
  ...props
}: ComponentProps<"label">) {
  return (
    <label
      className={cn(
        "mb-2 block text-[13px] font-[number:var(--font-weight-medium)] tracking-[-0.01em] text-[var(--color-fg-secondary)]",
        className,
      )}
      {...props}
    />
  );
}
