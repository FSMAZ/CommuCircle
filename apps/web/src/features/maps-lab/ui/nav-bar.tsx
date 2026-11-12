"use client";

import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { Badge } from "./badge";
import { cn } from "./cn";

type NavigationBarProps = {
  title?: string;
  subtitle?: string;
  className?: string;
};

export function NavigationBar({
  title = "CommuCircle",
  subtitle = "Premium Maps",
  className,
}: NavigationBarProps) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 28 }}
      className={cn(
        "pointer-events-none absolute left-4 top-[5.25rem] z-30 hidden md:block",
        className,
      )}
    >
      <div className="pointer-events-auto flex items-center gap-3 rounded-[22px] border border-white/10 bg-[var(--ml-glass)] px-3 py-2.5 shadow-2xl backdrop-blur-2xl">
        <Link
          href="/"
          aria-label="Back to app"
          className="flex size-9 items-center justify-center rounded-xl bg-white/6 text-white/70 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold tracking-tight text-white">
              {title}
            </span>
            <Badge tone="accent">LAB</Badge>
          </div>
          <div className="text-[11px] text-white/45">{subtitle}</div>
        </div>
      </div>
    </motion.header>
  );
}
