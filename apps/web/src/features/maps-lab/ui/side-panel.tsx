"use client";

import { AnimatePresence, motion } from "framer-motion";

import { cn } from "./cn";

type SidePanelProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
};

export function SidePanel({
  open,
  title,
  onClose,
  children,
  className,
}: SidePanelProps) {
  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.button
            type="button"
            aria-label="Close panel"
            className="absolute inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: 28, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 28, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className={cn(
              "absolute bottom-3 right-3 top-3 z-40 w-[min(360px,92vw)] overflow-hidden rounded-[28px] border border-white/10 bg-[var(--ml-glass)] shadow-2xl backdrop-blur-2xl",
              className,
            )}
          >
            <div className="flex items-center justify-between border-b border-white/8 px-5 py-4">
              <h2 className="text-sm font-semibold text-white">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                className="text-xs text-white/50 hover:text-white"
              >
                Close
              </button>
            </div>
            <div className="h-[calc(100%-57px)] overflow-y-auto p-5">{children}</div>
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  );
}
