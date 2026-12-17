import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/*
 * Shared building blocks for the full-screen marketing pages.
 * Wrap a page's sections in <div data-snap-page> and render <SectionScroller />
 * so one scroll moves one whole <Screen> on laptop and desktop.
 */

export function Eyebrow({
  children,
  light = false,
}: {
  children: ReactNode;
  light?: boolean;
}) {
  return (
    <p
      className={cn(
        "text-[14px] font-semibold",
        light ? "text-[var(--cc-color-2)]" : "text-[var(--cc-color-3)]",
      )}
    >
      {children}
    </p>
  );
}

export function Heading({
  children,
  className,
  light = false,
}: {
  children: ReactNode;
  className?: string;
  light?: boolean;
}) {
  return (
    <h2
      className={cn(
        "short:text-[2.1rem] mt-3 font-[family-name:var(--font-display)] text-[clamp(1.9rem,3.6vw,2.75rem)] leading-[1.08] font-extrabold tracking-[-0.025em]",
        light ? "text-white" : "text-[var(--cc-color-1)]",
        className,
      )}
    >
      {children}
    </h2>
  );
}

export function Lead({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "short:text-[15px] mt-4 max-w-md text-[16px] leading-relaxed text-[var(--color-fg-secondary)] md:text-[17px]",
        className,
      )}
    >
      {children}
    </p>
  );
}

export function Wrap({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[var(--container-lg)] px-[var(--space-page-x)] md:px-[var(--space-page-x-md)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * One screen of a marketing page. On laptop/desktop it fills the viewport below the
 * fixed header and is a scroll-snap stop; on phones/tablets it flows naturally.
 */
export function Screen({
  id,
  children,
  className,
  wave,
}: {
  id?: string;
  children: ReactNode;
  className?: string;
  /** Colour of the wave drawn along the bottom edge (the next section's colour). */
  wave?: string;
}) {
  return (
    <section
      id={id}
      data-snap-section
      className={cn(
        "short:pb-6 short:pt-[calc(4.5rem+1rem)] relative flex scroll-mt-16 flex-col justify-center overflow-hidden py-16 md:scroll-mt-[4.5rem] md:py-20 lg:min-h-svh lg:scroll-mt-0 lg:pt-[calc(4.5rem+2rem)] lg:pb-12",
        wave && "pb-24 md:pb-28",
        className,
      )}
    >
      {children}
      {wave ? (
        <svg
          aria-hidden
          viewBox="0 0 1440 90"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-10 w-full md:h-16"
        >
          <path
            d="M0 60c180-40 360-52 560-30s340 58 560 46c130-7 230-26 320-44v58H0Z"
            fill={wave}
          />
        </svg>
      ) : null}
    </section>
  );
}
