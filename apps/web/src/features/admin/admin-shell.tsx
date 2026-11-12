import type { ReactNode } from "react";

import { BrandLogo } from "@/components/brand-logo";

type AdminShellProps = {
  children: ReactNode;
  title?: string;
  description?: string;
};

export function AdminShell({ children, title, description }: AdminShellProps) {
  return (
    <div className="bg-canvas min-h-svh">
      <header className="border-line bg-surface border-b">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 md:px-8">
          <div className="flex items-center gap-3">
            <BrandLogo size={28} showName={false} link={false} />
            <div className="border-line hidden h-6 w-px sm:block" />
            <p className="hidden text-sm font-medium text-[var(--color-fg-secondary)] sm:block">
              Admin
            </p>
          </div>
          <p className="text-xs text-[var(--color-fg-muted)]">
            Pre-launch · 14 Sep 2026
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
        {(title || description) && (
          <header className="mb-6 md:mb-8">
            {title ? (
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-fg)]">
                {title}
              </h1>
            ) : null}
            {description ? (
              <p className="mt-1 max-w-2xl text-[15px] text-[var(--color-fg-muted)]">
                {description}
              </p>
            ) : null}
          </header>
        )}
        {children}
      </main>
    </div>
  );
}
