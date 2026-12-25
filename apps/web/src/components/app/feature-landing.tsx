"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";
import { useCallback, useState, useSyncExternalStore } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

export type FeatureLandingContent = {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  body: string;
  image: string;
  imageAlt: string;
  /** Small floating note on the photo. */
  badge: { icon: LucideIcon; title: string; text: string };
  steps: { icon: LucideIcon; title: string; text: string }[];
  cta: string;
  /** The tool isn't open yet: this page always shows and never leads into it. */
  comingSoon?: boolean;
  /** One honest line under the buttons. */
  footnote?: string;
};

const KEY = (id: string) => `cc-feature-entered:${id}`;

/** Fired on window when someone presses a landing's button. */
export const FEATURE_ENTERED_EVENT = "cc-feature-entered";

export function hasEnteredFeature(id: string): boolean {
  try {
    return Boolean(localStorage.getItem(KEY(id)));
  } catch {
    return true;
  }
}

/**
 * Tools inside the dashboard open on a short landing page the first time,
 * so people know what they are walking into. Pressing the button lets them in
 * and remembers it; the help button can bring the page back.
 */
export function useFeatureLanding(id: string | null) {
  // Read straight from storage; the server pretends it was entered, so the
  // landing never flashes for people who have already been in.
  const entered = useSyncExternalStore(
    subscribeToEntries,
    () => (id ? hasEnteredFeature(id) : true),
    () => true,
  );
  const [reopenedFor, setReopenedFor] = useState<string | null>(null);

  const enter = useCallback(() => {
    if (id) {
      try {
        localStorage.setItem(KEY(id), "1");
      } catch {
        /* ignore */
      }
      window.dispatchEvent(
        new CustomEvent(FEATURE_ENTERED_EVENT, { detail: id }),
      );
    }
    setReopenedFor(null);
  }, [id]);

  const reopen = useCallback(() => {
    if (id) setReopenedFor(id);
  }, [id]);

  return {
    visible: id !== null && (!entered || reopenedFor === id),
    enter,
    reopen,
  };
}

function subscribeToEntries(onChange: () => void) {
  window.addEventListener(FEATURE_ENTERED_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(FEATURE_ENTERED_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function FeatureLanding({
  content,
  onEnter,
  onBack,
  backLabel = "Back to home",
}: {
  content: FeatureLandingContent;
  onEnter: () => void;
  onBack?: () => void;
  backLabel?: string;
}) {
  const reduce = useReducedMotion();
  const Icon = content.icon;
  const Badge = content.badge.icon;
  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease },
        };

  return (
    <div className="relative mx-auto grid w-full max-w-[1080px] items-center gap-6 md:gap-8 lg:min-h-full lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 xl:gap-14">
      {/* Photo, arch-shaped */}
      <motion.div
        {...(reduce
          ? {}
          : {
              initial: { opacity: 0, scale: 0.96 },
              animate: { opacity: 1, scale: 1 },
              transition: { duration: 0.7, ease },
            })}
        className="relative order-first mx-auto w-full max-w-[440px] lg:order-last lg:max-w-none"
      >
        <div
          aria-hidden
          className="absolute -inset-3 rounded-t-[999px] rounded-b-[44px] bg-[radial-gradient(circle_at_30%_20%,color-mix(in_srgb,var(--cc-color-2)_35%,transparent),transparent_70%)] blur-2xl"
        />
        <div className="relative aspect-[16/10] overflow-hidden rounded-[32px] shadow-[0_30px_60px_-34px_rgba(2,40,24,0.7)] ring-1 ring-black/5 md:aspect-[16/9] lg:aspect-[4/5] lg:max-h-[calc(100svh-7rem)] lg:rounded-t-[999px] lg:rounded-b-[40px]">
          <Image
            src={content.image}
            alt={content.imageAlt}
            fill
            priority
            sizes="(min-width: 1024px) 460px, 100vw"
            className="object-cover"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-[linear-gradient(to_top,rgba(2,40,24,0.55),transparent_55%)]"
          />
        </div>

        <motion.div
          {...(reduce
            ? {}
            : {
                initial: { opacity: 0, x: -18 },
                animate: { opacity: 1, x: 0 },
                transition: { duration: 0.6, delay: 0.45, ease },
              })}
          className="absolute bottom-4 left-4 flex max-w-[80%] items-center gap-3 rounded-2xl bg-white/95 px-3.5 py-2.5 shadow-[0_18px_40px_-20px_rgba(2,40,24,0.6)] backdrop-blur lg:bottom-8 lg:-left-6"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--cc-color-3)] text-white">
            <Badge className="size-5 animate-[cc-float_3.4s_ease-in-out_infinite]" />
          </span>
          <span className="min-w-0">
            <span className="block text-[13px] leading-tight font-semibold text-[var(--cc-color-1)]">
              {content.badge.title}
            </span>
            <span className="block text-[11.5px] leading-snug text-[var(--color-fg-muted)]">
              {content.badge.text}
            </span>
          </span>
        </motion.div>
      </motion.div>

      {/* Words */}
      <div className="relative">
        <motion.p
          {...rise(0.05)}
          className="inline-flex items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_20%,transparent)] py-1 pr-3.5 pl-1 text-[12px] font-semibold text-[var(--cc-color-1)]"
        >
          <span className="grid size-6 place-items-center rounded-full bg-[var(--cc-color-3)] text-white">
            <Icon className="size-3.5" />
          </span>
          {content.eyebrow}
        </motion.p>
        {content.comingSoon ? (
          <motion.span
            {...rise(0.08)}
            className="ml-2 inline-flex h-8 items-center rounded-full bg-[#fdf0d2] px-3 align-top text-[12px] font-semibold text-[#8a5a00]"
          >
            Coming soon
          </motion.span>
        ) : null}

        <motion.h1
          {...rise(0.12)}
          className="short:lg:text-[2.05rem] mt-3 font-[family-name:var(--font-display)] text-[1.75rem] leading-[1.08] font-extrabold tracking-[-0.035em] text-balance text-[var(--cc-color-1)] md:text-[2.15rem] lg:text-[2.35rem]"
        >
          {content.title}
        </motion.h1>

        <motion.p
          {...rise(0.18)}
          className="mt-3 max-w-[34rem] text-[14.5px] leading-relaxed text-[var(--color-fg-secondary)] md:text-[15px]"
        >
          {content.body}
        </motion.p>

        <ol className="short:lg:mt-4 short:lg:gap-2 mt-5 grid gap-2.5">
          {content.steps.map((step, i) => {
            const StepIcon = step.icon;
            return (
              <motion.li
                key={step.title}
                {...(reduce
                  ? {}
                  : {
                      initial: { opacity: 0, x: 14 },
                      animate: { opacity: 1, x: 0 },
                      transition: {
                        duration: 0.5,
                        delay: 0.26 + i * 0.08,
                        ease,
                      },
                    })}
                className="group short:lg:py-2.5 flex items-start gap-3 rounded-[18px] bg-[var(--color-bg-elevated)] p-3 shadow-[0_14px_30px_-26px_rgba(2,40,24,0.55)] ring-1 ring-[var(--color-border)] transition-transform hover:-translate-y-0.5"
              >
                <span className="relative grid size-10 shrink-0 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)] text-[var(--cc-color-3)] transition-transform group-hover:scale-110 group-hover:-rotate-6">
                  <StepIcon className="size-[18px]" />
                  {content.comingSoon ? null : (
                    <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-[var(--cc-color-1)] text-[10px] font-bold text-white">
                      {i + 1}
                    </span>
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold text-[var(--cc-color-1)]">
                    {step.title}
                  </span>
                  <span className="block text-[12.5px] leading-snug text-[var(--color-fg-muted)]">
                    {step.text}
                  </span>
                </span>
              </motion.li>
            );
          })}
        </ol>

        <motion.div
          {...rise(0.5)}
          className="short:lg:mt-4 mt-6 flex flex-wrap items-center gap-3"
        >
          <button
            type="button"
            onClick={onEnter}
            className="group inline-flex h-12 items-center gap-2 rounded-full bg-[var(--cc-color-3)] px-7 text-[15px] font-semibold text-white shadow-[0_16px_34px_-16px_rgba(0,158,70,0.95)] transition-colors hover:bg-[var(--cc-color-1)]"
          >
            {content.cta}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </button>
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex h-12 items-center gap-2 rounded-full px-4 text-[14px] font-semibold text-[var(--cc-color-1)] transition-colors hover:bg-[var(--color-bg-muted)]"
            >
              <ArrowLeft className="size-4" />
              {backLabel}
            </button>
          ) : null}
        </motion.div>

        {content.footnote ? (
          <motion.p
            {...rise(0.58)}
            className="mt-3 text-[12px] text-[var(--color-fg-muted)]"
          >
            {content.footnote}
          </motion.p>
        ) : null}
      </div>
    </div>
  );
}
