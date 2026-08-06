import * as React from "react";

import { cn } from "../lib/utils";

export type NavigationBarProps = {
  title?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  className?: string;
};

export function NavigationBar({
  title,
  leading,
  trailing,
  className,
}: NavigationBarProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-[var(--z-sticky)] border-b border-[var(--color-border)] bg-[var(--color-bg-elevated)]/95 backdrop-blur-sm",
        className,
      )}
    >
      <div className="mx-auto flex h-[var(--nav-height)] w-full max-w-[var(--container-md)] items-center gap-[var(--space-2)] px-[var(--space-page-x)] md:px-[var(--space-page-x-md)]">
        <div className="flex min-w-[var(--touch-min)] items-center justify-start">
          {leading}
        </div>
        <div className="flex flex-1 justify-center">
          {title ? (
            <h1 className="truncate font-[family-name:var(--font-display)] text-[length:var(--text-lg)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
              {title}
            </h1>
          ) : null}
        </div>
        <div className="flex min-w-[var(--touch-min)] items-center justify-end">
          {trailing}
        </div>
      </div>
    </header>
  );
}
