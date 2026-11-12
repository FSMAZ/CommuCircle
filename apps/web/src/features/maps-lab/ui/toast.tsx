"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { create } from "zustand";

import { cn } from "./cn";

type ToastTone = "info" | "success" | "danger";

type ToastItem = {
  id: string;
  title: string;
  description?: string;
  tone?: ToastTone;
};

type ToastStore = {
  items: ToastItem[];
  push: (t: Omit<ToastItem, "id">) => void;
  dismiss: (id: string) => void;
};

export const useToastStore = create<ToastStore>((set) => ({
  items: [],
  push: (t) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ items: [...s.items, { ...t, id }].slice(-3) }));
    window.setTimeout(() => {
      set((s) => ({ items: s.items.filter((i) => i.id !== id) }));
    }, 3200);
  },
  dismiss: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
}));

const toneClass: Record<ToastTone, string> = {
  info: "border-[var(--ml-accent)]/30",
  success: "border-[var(--ml-success)]/35",
  danger: "border-[var(--ml-danger)]/35",
};

export function ToastViewport() {
  const items = useToastStore((s) => s.items);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div className="pointer-events-none absolute inset-x-0 top-20 z-50 flex flex-col items-center gap-2 px-4">
      <AnimatePresence>
        {items.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            className={cn(
              "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border bg-[var(--ml-glass)] px-4 py-3 shadow-2xl backdrop-blur-2xl",
              toneClass[item.tone ?? "info"],
            )}
          >
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-white">{item.title}</div>
              {item.description ? (
                <div className="mt-0.5 text-xs text-white/55">
                  {item.description}
                </div>
              ) : null}
            </div>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => dismiss(item.id)}
              className="text-white/40 hover:text-white"
            >
              <X className="size-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
