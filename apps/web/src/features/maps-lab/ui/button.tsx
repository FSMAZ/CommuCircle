"use client";

import { motion, type HTMLMotionProps } from "framer-motion";

import { cn } from "./cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "glass";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-[var(--ml-accent)] text-black shadow-[0_0_24px_rgba(61,216,255,0.35)] hover:brightness-110",
  secondary: "bg-[var(--ml-surface)] text-white hover:bg-white/10",
  ghost: "bg-transparent text-white/80 hover:bg-white/8",
  danger:
    "bg-[var(--ml-danger)]/15 text-[var(--ml-danger)] hover:bg-[var(--ml-danger)]/25",
  glass:
    "bg-[var(--ml-glass)] text-[var(--ml-accent)] border border-white/10 backdrop-blur-xl hover:bg-white/10",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-xs rounded-xl",
  md: "h-11 px-4 text-sm rounded-2xl",
  lg: "h-12 px-5 text-sm font-semibold rounded-2xl",
  icon: "size-11 rounded-2xl",
};

type ButtonProps = HTMLMotionProps<"button"> & {
  variant?: Variant;
  size?: Size;
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <motion.button
      type="button"
      whileTap={disabled ? undefined : { scale: 0.96 }}
      whileHover={disabled ? undefined : { scale: 1.02 }}
      transition={{ type: "spring", stiffness: 420, damping: 28 }}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-medium outline-none transition focus-visible:ring-2 focus-visible:ring-[var(--ml-accent)]/60 disabled:pointer-events-none disabled:opacity-40",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
}
