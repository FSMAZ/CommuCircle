import { cva, type VariantProps } from "class-variance-authority";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import * as React from "react";

import { cn } from "../lib/utils";

const alertVariants = cva(
  "relative flex w-full gap-[var(--space-3)] rounded-[var(--radius-md)] border px-[var(--space-4)] py-[var(--space-3)] text-[length:var(--text-sm)]",
  {
    variants: {
      variant: {
        info: "border-[var(--color-info-border)] bg-[var(--color-info-subtle)] text-[var(--color-info)]",
        success:
          "border-[var(--color-success-border)] bg-[var(--color-success-subtle)] text-[var(--color-success)]",
        warning:
          "border-[var(--color-warning-border)] bg-[var(--color-warning-subtle)] text-[var(--color-warning)]",
        danger:
          "border-[var(--color-danger-border)] bg-[var(--color-danger-subtle)] text-[var(--color-danger)]",
      },
    },
    defaultVariants: { variant: "info" },
  },
);

const icons = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: AlertCircle,
};

export type AlertProps = React.HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof alertVariants> & {
    title?: string;
  };

export function Alert({
  className,
  variant = "info",
  title,
  children,
  ...props
}: AlertProps) {
  const Icon = icons[variant ?? "info"];
  return (
    <div
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      <Icon className="mt-[var(--space-1)] size-5 shrink-0" aria-hidden />
      <div className="flex flex-col gap-[var(--space-1)]">
        {title ? (
          <p className="font-[number:var(--font-weight-semibold)]">{title}</p>
        ) : null}
        {children ? <div className="opacity-90">{children}</div> : null}
      </div>
    </div>
  );
}
