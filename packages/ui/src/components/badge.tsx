import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "../lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-[var(--radius-sm)] px-[var(--space-2)] py-[var(--space-1)] text-[length:var(--text-xs)] font-[number:var(--font-weight-medium)]",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--color-bg-muted)] text-[var(--color-fg-secondary)]",
        neutral:
          "bg-[var(--color-bg-muted)] text-[var(--color-fg-secondary)]",
        brand:
          "bg-[var(--color-brand-subtle)] text-[var(--color-brand)]",
        success:
          "bg-[var(--color-success-subtle)] text-[var(--color-success)]",
        warning:
          "bg-[var(--color-warning-subtle)] text-[var(--color-warning)]",
        danger:
          "bg-[var(--color-danger-subtle)] text-[var(--color-danger)]",
        info: "bg-[var(--color-info-subtle)] text-[var(--color-info)]",
        accent:
          "bg-[var(--color-accent-subtle)] text-[var(--color-accent)]",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export type BadgeProps = React.HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
