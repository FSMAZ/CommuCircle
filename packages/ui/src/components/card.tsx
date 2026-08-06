import * as React from "react";

import { cn } from "../lib/utils";

export type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  /** Interactive object container (Constitution). Adds affordance styles. */
  interactive?: boolean;
};

/**
 * Interactive object container only (Constitution).
 * Do not use for static chrome or hero sections.
 */
export function Card({ className, interactive, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[var(--color-fg)] shadow-[var(--elev-0)]",
        interactive &&
          "cursor-pointer transition-[var(--transition-shadow),var(--transition-colors)] hover:border-[var(--color-border-strong)] hover:shadow-[var(--elev-1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-col gap-[var(--space-1)] p-[var(--space-4)]",
        className,
      )}
      {...props}
    />
  );
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        "font-[family-name:var(--font-display)] text-[length:var(--text-lg)] font-[number:var(--font-weight-semibold)] leading-[var(--leading-lg)]",
        className,
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn(
        "text-[length:var(--text-sm)] text-[var(--color-fg-secondary)]",
        className,
      )}
      {...props}
    />
  );
}

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("p-[var(--space-4)] pt-0", className)} {...props} />
  );
}

export function CardFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex items-center gap-[var(--space-2)] p-[var(--space-4)] pt-0",
        className,
      )}
      {...props}
    />
  );
}
