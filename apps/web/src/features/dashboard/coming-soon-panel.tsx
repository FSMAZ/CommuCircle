"use client";

import type { LucideIcon } from "lucide-react";
import { Sparkles } from "lucide-react";

type ComingSoonPanelProps = {
  title: string;
  description: string;
  icon?: LucideIcon;
};

export function ComingSoonPanel({
  title,
  description,
  icon: Icon = Sparkles,
}: ComingSoonPanelProps) {
  return (
    <div className="flex flex-col items-center gap-4 py-10 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)]">
        <Icon className="size-6 text-[var(--color-brand)]" />
      </span>
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-[1.35rem] font-extrabold text-[var(--cc-color-1)]">
          {title}
        </h2>
        <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
          {description}
        </p>
      </div>
      <span className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-[var(--color-fg-muted)] uppercase">
        Coming soon
      </span>
    </div>
  );
}
