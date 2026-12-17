"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, Check, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

export type ScreenIntroContent = {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  body: string;
  points: string[];
  cta?: string;
};

const KEY = (id: string) => `cc-intro-seen:${id}`;

/**
 * First-visit explainer for an app screen. Shows once per screen per browser,
 * and can be reopened from the help button (`useScreenIntro().open`).
 */
export function useScreenIntro(id: string | null) {
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    try {
      if (!localStorage.getItem(KEY(id))) setOpenId(id);
      else setOpenId(null);
    } catch {
      /* storage blocked: skip intros rather than nag every visit */
    }
  }, [id]);

  const close = useCallback(() => {
    if (!openId) return;
    try {
      localStorage.setItem(KEY(openId), "1");
    } catch {
      /* ignore */
    }
    setOpenId(null);
  }, [openId]);

  const open = useCallback(() => {
    if (id) setOpenId(id);
  }, [id]);

  return { visible: openId !== null && openId === id, open, close };
}

export function ScreenIntro({
  content,
  visible,
  onClose,
}: {
  content: ScreenIntroContent | undefined;
  visible: boolean;
  onClose: () => void;
}) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, onClose]);

  return (
    <AnimatePresence>
      {visible && content ? (
        <motion.div
          key="intro"
          className="fixed inset-0 z-[80] flex items-end justify-center p-3 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="absolute inset-0 bg-[rgba(2,40,24,0.45)] backdrop-blur-[3px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="screen-intro-title"
            className="relative w-full max-w-[26rem] overflow-hidden rounded-[2rem] bg-[var(--color-bg-elevated)] shadow-[0_40px_90px_-30px_rgba(2,40,24,0.6)]"
            initial={reduce ? false : { y: 40, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={reduce ? undefined : { y: 30, opacity: 0 }}
            transition={{ duration: 0.5, ease }}
          >
            {/* Header band with a wave */}
            <div className="relative h-36 overflow-hidden bg-[var(--cc-color-1)]">
              <div className="absolute -top-16 -right-10 size-56 rounded-full bg-[radial-gradient(circle,rgba(112,185,75,0.45),transparent_65%)]" />
              <svg
                aria-hidden
                viewBox="0 0 400 60"
                preserveAspectRatio="none"
                className="absolute inset-x-0 -bottom-px h-10 w-full text-[var(--color-bg-elevated)]"
              >
                <path
                  fill="currentColor"
                  d="M0 40c60-25 130-35 200-15s140 30 200 0v35H0z"
                />
              </svg>
              <motion.svg
                aria-hidden
                viewBox="0 0 400 140"
                className="absolute inset-0 h-full w-full"
                fill="none"
              >
                <motion.path
                  d="M20 110 C 110 40, 190 130, 280 60 S 370 40, 390 70"
                  stroke="rgba(255,255,255,0.35)"
                  strokeWidth="2"
                  strokeDasharray="2 7"
                  strokeLinecap="round"
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.4, ease, delay: 0.2 }}
                />
              </motion.svg>
              <motion.span
                className="absolute top-7 left-6 grid size-16 place-items-center rounded-[1.25rem] bg-white text-[var(--cc-color-1)] shadow-lg"
                initial={reduce ? false : { scale: 0, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 16,
                  delay: 0.25,
                }}
              >
                <content.icon className="size-7" />
              </motion.span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="absolute top-4 right-4 grid size-9 place-items-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="px-6 pt-2 pb-6">
              <p className="text-[12px] font-semibold tracking-[0.14em] text-[var(--cc-color-3)] uppercase">
                {content.eyebrow}
              </p>
              <h2
                id="screen-intro-title"
                className="mt-1.5 font-[family-name:var(--font-display)] text-[1.55rem] leading-tight font-extrabold text-[var(--cc-color-1)]"
              >
                {content.title}
              </h2>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-fg-secondary)]">
                {content.body}
              </p>
              <ul className="mt-4 space-y-2.5">
                {content.points.map((p, i) => (
                  <motion.li
                    key={p}
                    className="flex items-start gap-3 text-[14px] text-[var(--color-fg)]"
                    initial={reduce ? false : { opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: 0.35 + i * 0.08, ease }}
                  >
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--cc-color-3)_14%,transparent)] text-[var(--cc-color-3)]">
                      <Check className="size-3" strokeWidth={3} />
                    </span>
                    {p}
                  </motion.li>
                ))}
              </ul>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--cc-color-3)] text-[15px] font-semibold text-white transition-colors hover:bg-[var(--cc-color-1)]"
                autoFocus
              >
                {content.cta ?? "Got it, let's go"}
                <ArrowRight className="size-4" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
