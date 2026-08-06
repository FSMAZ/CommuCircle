import type { ReactNode } from "react";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-[var(--color-bg)] text-[var(--color-fg)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-[var(--space-4)] focus:top-[var(--space-4)] focus:z-[var(--z-max)] focus:rounded-[var(--radius-sm)] focus:bg-[var(--color-bg-elevated)] focus:px-[var(--space-4)] focus:py-[var(--space-3)] focus:text-[var(--color-fg)] focus:shadow-[var(--elev-2)]"
      >
        Skip to content
      </a>
      {children}
    </div>
  );
}
