import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function Prose({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex max-w-[42rem] flex-col gap-[var(--space-5)] text-[length:var(--text-lg)] leading-[var(--leading-lg)] text-[var(--color-fg-secondary)]",
        "[&_h2]:mt-[var(--space-8)] [&_h2]:font-[family-name:var(--font-display)] [&_h2]:text-[length:var(--text-xl)] [&_h2]:font-[number:var(--font-weight-semibold)] [&_h2]:text-[var(--color-fg)]",
        "[&_h3]:mt-[var(--space-6)] [&_h3]:text-[length:var(--text-lg)] [&_h3]:font-[number:var(--font-weight-semibold)] [&_h3]:text-[var(--color-fg)]",
        "[&_p]:text-[length:var(--text-lg)] [&_p]:leading-[var(--leading-lg)]",
        "[&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-[var(--space-2)] [&_ul]:pl-[var(--space-5)]",
        "[&_a]:text-[var(--color-brand)] [&_a]:underline-offset-4 hover:[&_a]:underline",
        className,
      )}
    >
      {children}
    </div>
  );
}
