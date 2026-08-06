import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "../lib/utils";

export type BottomNavItem = {
  key: string;
  label: string;
  icon: React.ReactNode;
  href?: string;
  active?: boolean;
  onSelect?: () => void;
};

const itemVariants = cva(
  "flex min-h-[var(--touch-min)] min-w-[var(--bottom-nav-item-min)] flex-1 flex-col items-center justify-center gap-[var(--space-1)] rounded-[var(--radius-sm)] text-[length:var(--text-xs)] font-[number:var(--font-weight-medium)] transition-[var(--transition-colors)]",
  {
    variants: {
      active: {
        true: "text-[var(--color-brand)]",
        false: "text-[var(--color-fg-muted)]",
      },
    },
    defaultVariants: { active: false },
  },
);

export type BottomNavigationProps = {
  items: BottomNavItem[];
  className?: string;
} & VariantProps<typeof itemVariants>;

/**
 * Mobile primary navigation. Max 5 destinations (Constitution).
 * Labels always present under icons.
 */
export function BottomNavigation({ items, className }: BottomNavigationProps) {
  if (items.length > 5) {
    throw new Error("BottomNavigation supports at most 5 items");
  }

  return (
    <nav
      aria-label="Primary"
      className={cn(
        "fixed inset-x-0 bottom-0 z-[var(--z-nav)] border-t border-[var(--color-border)] bg-[var(--color-bg-elevated)] pb-[env(safe-area-inset-bottom)]",
        className,
      )}
    >
      <ul
        className="mx-auto flex h-[var(--bottom-nav-height)] max-w-[var(--container-md)] items-stretch px-[var(--space-2)]"
      >
        {items.map((item) => {
          const content = (
            <>
              <span className="[&_svg]:size-6" aria-hidden>
                {item.icon}
              </span>
              <span>{item.label}</span>
            </>
          );
          return (
            <li key={item.key} className="flex flex-1">
              {item.href ? (
                <a
                  href={item.href}
                  className={cn(itemVariants({ active: item.active }))}
                  aria-current={item.active ? "page" : undefined}
                >
                  {content}
                </a>
              ) : (
                <button
                  type="button"
                  className={cn(itemVariants({ active: item.active }))}
                  aria-current={item.active ? "page" : undefined}
                  onClick={item.onSelect}
                >
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
