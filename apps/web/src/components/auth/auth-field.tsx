"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";

import { cn } from "@/lib/utils";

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

/** Password field with show/hide toggle. */
export function AuthPasswordInput({
  className,
  ...props
}: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <AuthInput
        {...props}
        type={visible ? "text" : "password"}
        className={cn("pr-12", className)}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        disabled={props.disabled}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-[14px] text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-fg)] disabled:opacity-50"
      >
        {visible ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
      </button>
    </div>
  );
}
