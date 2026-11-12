"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

import { useRealtimeStore } from "./realtime-store";

export function LiveNotifications() {
  const items = useRealtimeStore((s) => s.notifications);
  const dismiss = useRealtimeStore((s) => s.dismissNotification);
  const role = useRealtimeStore((s) => s.role);

  if (role === "compose") return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-[4.75rem] z-40 flex flex-col items-center gap-2 px-3 sm:items-end sm:pr-20">
      <AnimatePresence>
        {items.slice(-3).map((n) => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            className="pointer-events-auto w-full max-w-sm rounded-2xl border border-white/12 bg-[var(--ml-glass)] px-4 py-3 shadow-2xl backdrop-blur-2xl"
          >
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-white">{n.title}</div>
                {n.description ? (
                  <div className="mt-0.5 text-xs text-white/55">
                    {n.description}
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                aria-label="Dismiss"
                onClick={() => dismiss(n.id)}
                className="text-white/35 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
