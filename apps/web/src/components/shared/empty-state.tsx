"use client";

import { EmptyState as UiEmptyState } from "@commucircle/ui";

import type { EmptyStateProps } from "@/types/ui";

/** App adapter over Design System EmptyState. */
export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) {
  return (
    <UiEmptyState
      title={title}
      description={description}
      action={
        actionLabel
          ? {
              label: actionLabel,
              href: actionHref,
              onClick: onAction,
            }
          : undefined
      }
      className="items-start px-0 py-0 text-left"
    />
  );
}
