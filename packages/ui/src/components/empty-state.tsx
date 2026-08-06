import * as React from "react";

import { cn } from "../lib/utils";
import { Button, type ButtonProps } from "./button";

export type EmptyStateProps = {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick?: () => void;
    href?: string;
  } & Pick<ButtonProps, "variant">;
  className?: string;
};

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-[var(--space-4)] px-[var(--space-6)] py-[var(--space-12)] text-center",
        className,
      )}
    >
      {icon ? (
        <div
          className="flex size-14 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-bg-muted)] text-[var(--color-fg-muted)] [&_svg]:size-7"
          aria-hidden
        >
          {icon}
        </div>
      ) : null}
      <div className="flex max-w-[var(--container-xs)] flex-col gap-[var(--space-2)]">
        <h2 className="font-[family-name:var(--font-display)] text-[length:var(--text-xl)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
          {title}
        </h2>
        {description ? (
          <p className="text-[length:var(--text-sm)] text-[var(--color-fg-secondary)]">
            {description}
          </p>
        ) : null}
      </div>
      {action ? (
        action.href ? (
          <Button asChild variant={action.variant ?? "primary"}>
            <a href={action.href}>{action.label}</a>
          </Button>
        ) : (
          <Button
            type="button"
            variant={action.variant ?? "primary"}
            onClick={action.onClick}
          >
            {action.label}
          </Button>
        )
      ) : null}
    </div>
  );
}
