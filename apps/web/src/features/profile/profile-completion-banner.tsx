"use client";

import type { ProfileCompletion } from "@/features/profile/profile-api";
import { suggestedNextLabel } from "@/features/profile/profile-api";

type ProfileCompletionBannerProps = {
  completion: ProfileCompletion;
};

export function ProfileCompletionBanner({
  completion,
}: ProfileCompletionBannerProps) {
  if (completion.phase === "complete" || completion.suggestedNext.length === 0) {
    return null;
  }

  return (
    <aside className="rounded-[18px] border border-[color-mix(in_srgb,var(--color-brand)_22%,transparent)] bg-[color-mix(in_srgb,var(--color-brand)_8%,var(--color-bg))] px-4 py-3.5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-brand)]">
        Build your profile over time
      </p>
      <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--color-fg-secondary)]">
        Basic identity is enough to stay active. Add these when you&apos;re
        ready — nothing here blocks your account.
      </p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {completion.suggestedNext.slice(0, 4).map((item) => (
          <li
            key={item}
            className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3 py-1 text-[12px] font-medium text-[var(--color-fg-muted)]"
          >
            {suggestedNextLabel(item)}
          </li>
        ))}
      </ul>
    </aside>
  );
}
