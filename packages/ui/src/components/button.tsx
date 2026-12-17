import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "../lib/utils";

const buttonVariants = cva(
  [
    "relative inline-flex cursor-pointer items-center justify-center gap-[var(--space-2)] overflow-hidden isolate",
    // Phones: let long labels wrap instead of being clipped by overflow-hidden (seen at 320px).
    "whitespace-nowrap max-sm:whitespace-normal max-sm:text-center max-sm:text-balance rounded-[var(--radius-full)]",
    "font-[family-name:var(--font-sans)] text-[length:var(--text-sm)] font-[number:var(--font-weight-semibold)]",
    "transition-[var(--transition-premium)]",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)]",
    "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none disabled:translate-y-0",
    "active:translate-y-0 active:scale-[0.98]",
    "[&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0",
    "z-0 [&_*]:relative [&_*]:z-10",
  ].join(" "),
  {
    variants: {
      variant: {
        primary: [
          "border-0 text-[var(--color-on-brand)]",
          "bg-[var(--color-brand)]",
          "shadow-[var(--shadow-button)]",
          "hover:-translate-y-0.5 hover:bg-[var(--color-brand-hover)] hover:shadow-[var(--shadow-button-hover)]",
          "before:pointer-events-none before:absolute before:inset-x-[6%] before:top-[5%] before:z-0 before:h-[46%] before:rounded-[var(--radius-full)]",
          "before:bg-[linear-gradient(180deg,rgb(255_255_255/0.5),transparent)] before:content-['']",
          "after:pointer-events-none after:absolute after:inset-0 after:z-0 after:rounded-[var(--radius-full)] after:content-['']",
          "after:ring-1 after:ring-inset after:ring-[rgb(255_255_255/0.28)]",
        ].join(" "),
        secondary: [
          "border border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[var(--color-fg)]",
          "shadow-[var(--shadow-button-secondary)]",
          "hover:-translate-y-0.5 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-button-secondary-hover)]",
          "before:pointer-events-none before:absolute before:inset-x-[8%] before:top-[6%] before:z-0 before:h-[42%] before:rounded-[var(--radius-full)]",
          "before:bg-[linear-gradient(180deg,rgb(255_255_255/0.55),transparent)] before:content-['']",
        ].join(" "),
        ghost: [
          "border-0 bg-transparent text-[var(--color-fg)] shadow-none",
          "hover:bg-[var(--color-bg-muted)]",
        ].join(" "),
        outline: [
          "border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-fg)]",
          "shadow-[var(--shadow-button-secondary)]",
          "hover:-translate-y-0.5 hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] hover:shadow-[var(--shadow-button-secondary-hover)]",
        ].join(" "),
        danger: [
          "border-0 bg-[var(--color-danger)] text-[var(--color-on-brand)]",
          "shadow-[var(--shadow-button-danger)]",
          "hover:-translate-y-0.5 hover:shadow-[var(--shadow-button-danger-hover)]",
          "before:pointer-events-none before:absolute before:inset-x-[6%] before:top-[5%] before:z-0 before:h-[46%] before:rounded-[var(--radius-full)]",
          "before:bg-[linear-gradient(180deg,rgb(255_255_255/0.4),transparent)] before:content-['']",
        ].join(" "),
        link: "h-auto min-h-0 rounded-none border-0 bg-transparent px-0 py-0 text-[var(--color-brand)] underline-offset-4 shadow-none before:hidden after:hidden hover:underline active:scale-100",
      },
      size: {
        sm: "h-auto min-h-0 py-[var(--button-pad-y)] px-[var(--button-pad-x)]",
        md: "h-auto min-h-0 py-[var(--button-pad-y)] px-[var(--button-pad-x)]",
        lg: "h-auto min-h-0 py-[var(--button-pad-y)] px-[var(--button-pad-x)] text-[length:var(--text-md)]",
        icon: "size-[var(--touch-min)] min-h-[var(--touch-min)] min-w-[var(--touch-min)] p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, asChild = false, type = "button", style, ...props },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    const isTextButton = size !== "icon" && variant !== "link";
    const glossStyle =
      variant === "primary" || variant === undefined
        ? ({
            backgroundImage: "var(--gradient-button-primary)",
            backgroundColor: "var(--color-brand)",
            color: "var(--color-on-brand)",
            ...(isTextButton
              ? {
                  paddingTop: "var(--button-pad-y)",
                  paddingBottom: "var(--button-pad-y)",
                  paddingLeft: "var(--button-pad-x)",
                  paddingRight: "var(--button-pad-x)",
                }
              : null),
            ...style,
          } as React.CSSProperties)
        : isTextButton
          ? ({
              paddingTop: "var(--button-pad-y)",
              paddingBottom: "var(--button-pad-y)",
              paddingLeft: "var(--button-pad-x)",
              paddingRight: "var(--button-pad-x)",
              ...style,
            } as React.CSSProperties)
          : style;

    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        style={glossStyle}
        {...(!asChild ? { type } : {})}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
