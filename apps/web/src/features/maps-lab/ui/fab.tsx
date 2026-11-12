"use client";

import { motion } from "framer-motion";

import { cn } from "./cn";

type FabProps = {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
};

export function FloatingActionButton({
  label,
  onClick,
  children,
  className,
}: FabProps) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      onClick={onClick}
      whileHover={{ scale: 1.05, y: -2 }}
      whileTap={{ scale: 0.94 }}
      transition={{ type: "spring", stiffness: 420, damping: 24 }}
      className={cn(
        "relative flex size-14 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-[var(--ml-accent)] text-black shadow-[0_12px_40px_rgba(0,210,242,0.4)]",
        className,
      )}
    >
      <span className="pointer-events-none absolute inset-0 rounded-full bg-white/20 opacity-0 transition group-active:opacity-100" />
      {children}
    </motion.button>
  );
}
