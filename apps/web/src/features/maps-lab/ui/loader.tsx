"use client";

import { motion } from "framer-motion";

import { cn } from "./cn";

export function Loader({ className, label = "Loading" }: { className?: string; label?: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn("flex items-center justify-center gap-2", className)}
    >
      <motion.span
        className="size-2 rounded-full bg-[var(--ml-accent)]"
        animate={{ scale: [1, 1.35, 1], opacity: [0.5, 1, 0.5] }}
        transition={{ repeat: Infinity, duration: 0.9, ease: "easeInOut" }}
      />
      <motion.span
        className="size-2 rounded-full bg-[var(--ml-glow)]"
        animate={{ scale: [1, 1.35, 1], opacity: [0.5, 1, 0.5] }}
        transition={{
          repeat: Infinity,
          duration: 0.9,
          ease: "easeInOut",
          delay: 0.15,
        }}
      />
      <motion.span
        className="size-2 rounded-full bg-[var(--ml-accent)]"
        animate={{ scale: [1, 1.35, 1], opacity: [0.5, 1, 0.5] }}
        transition={{
          repeat: Infinity,
          duration: 0.9,
          ease: "easeInOut",
          delay: 0.3,
        }}
      />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl bg-black/5",
        className,
      )}
    >
      <motion.div
        className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-black/5 to-transparent"
        animate={{ x: ["-100%", "100%"] }}
        transition={{ repeat: Infinity, duration: 1.4, ease: "linear" }}
      />
    </div>
  );
}

export function MapBootLoader() {
  return (
    <motion.div
      className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-[#050508]/92 backdrop-blur-md"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, filter: "blur(8px)" }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <div className="flex flex-col items-center gap-4">
        <motion.div
          className="relative size-16 rounded-full border border-[var(--ml-accent)]/30"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 2.4, ease: "linear" }}
        >
          <span className="absolute inset-1 rounded-full border-t-2 border-[var(--ml-accent)]" />
          <span className="absolute inset-3 rounded-full bg-[var(--ml-accent)]/10 shadow-[0_0_28px_rgba(61,216,255,0.4)]" />
        </motion.div>
        <div className="text-center">
          <div className="text-sm font-semibold tracking-wide text-white">
            CommuCircle Maps
          </div>
          <div className="mt-1 text-xs text-white/50">Opening map…</div>
        </div>
        <Loader />
      </div>
    </motion.div>
  );
}
