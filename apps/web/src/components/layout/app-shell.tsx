import type { ReactNode } from "react";

import { BrandLogo } from "@/components/brand-logo";

type AppShellProps = {
  children: ReactNode;
};

/**
 * Mobile-first product chrome.
 * Desktop adapts via max-width, never designed desktop-first.
 */
export function AppShell({ children }: AppShellProps) {
  return (
    <div className="bg-canvas flex min-h-full flex-1 flex-col">
      <header className="border-line bg-surface/90 border-b backdrop-blur-sm">
        <div className="mx-auto flex h-14 w-full max-w-[720px] items-center px-4 md:px-6">
          <BrandLogo size={28} showName={false} link={false} />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col px-4 py-6 md:px-6 md:py-8">
        {children}
      </main>
    </div>
  );
}
