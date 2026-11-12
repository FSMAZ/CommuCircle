"use client";

import { motion, type HTMLMotionProps } from "framer-motion";

import { cn } from "./cn";

type CardProps = HTMLMotionProps<"div"> & {
  padding?: "none" | "sm" | "md" | "lg";
};

const pads = {
  none: "",
  sm: "p-3",
  md: "p-4",
  lg: "p-5",
};

export function Card({
  className,
  padding = "md",
  children,
  ...props
}: CardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ type: "spring", stiffness: 280, damping: 26 }}
      className={cn(
        "rounded-[28px] border border-white/10 bg-[var(--ml-glass)] shadow-[0_20px_60px_rgba(0,0,0,0.45)] backdrop-blur-2xl",
        pads[padding],
        className,
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}
