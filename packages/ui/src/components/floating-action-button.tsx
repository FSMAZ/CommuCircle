import * as React from "react";

import { cn } from "../lib/utils";
import { Button, type ButtonProps } from "./button";

export type FloatingActionButtonProps = Omit<ButtonProps, "size" | "variant"> & {
  label: string;
  icon: React.ReactNode;
};

/** Thumb-zone FAB. Prefer labeled actions; icon-only requires accessible label. */
export function FloatingActionButton({
  label,
  icon,
  className,
  ...props
}: FloatingActionButtonProps) {
  return (
    <Button
      type="button"
      variant="primary"
      size="lg"
      aria-label={label}
      className={cn(
        "fixed bottom-[calc(var(--bottom-nav-height)+var(--space-4)+env(safe-area-inset-bottom))] right-[var(--space-4)] z-[var(--z-fab)] rounded-[var(--radius-full)] shadow-[var(--elev-2)]",
        className,
      )}
      {...props}
    >
      <span aria-hidden className="[&_svg]:size-5">
        {icon}
      </span>
      <span className="hidden sm:inline">{label}</span>
    </Button>
  );
}
