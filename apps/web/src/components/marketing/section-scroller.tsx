"use client";

import { useEffect } from "react";

/**
 * Laptop/desktop "one scroll = one section" flow for pages wrapped in
 * `[data-snap-page]` with `[data-snap-section]` children.
 *
 * - Only runs on screens ≥1024px wide and ≥560px tall, and never when the
 *   visitor prefers reduced motion. Phones and tablets keep native scrolling.
 * - One wheel gesture moves one stop. The browser's own smooth scroll is off
 *   here so it cannot carry the page into a second section.
 * - A section much taller than the screen eases inside itself, and stops at
 *   its own edge. The next gesture continues.
 */
const DURATION = 720;
/** Quiet time after a move finishes before another section can move. */
const COOLDOWN = 520;
/** Gap in the wheel stream that starts a new gesture. One gesture moves once. */
const NEW_GESTURE_MS = 280;
const KEYS_DOWN = new Set(["PageDown", "ArrowDown", " "]);
const KEYS_UP = new Set(["PageUp", "ArrowUp"]);

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function SectionScroller() {
  useEffect(() => {
    const media = window.matchMedia(
      "(min-width: 1024px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)",
    );
    const root = document.documentElement;

    let animating = false;
    let lockUntil = 0;
    let lastWheel = 0;
    /** The current gesture has already moved a section. */
    let gestureSpent = false;
    let frame = 0;
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";

    const sections = () =>
      Array.from(
        document.querySelectorAll<HTMLElement>(
          "[data-snap-page] [data-snap-section]",
        ),
      );
    const maxScroll = () => root.scrollHeight - window.innerHeight;

    /** Stops: every section top (with its height), then the very bottom (footer). */
    const stops = () => {
      const list = sections().map((s) => {
        const r = s.getBoundingClientRect();
        return { top: Math.round(r.top + window.scrollY), height: r.height };
      });
      const end = Math.round(maxScroll());
      if (end > (list.at(-1)?.top ?? 0) + 4) list.push({ top: end, height: 0 });
      return list;
    };

    function animateTo(target: number) {
      cancelAnimationFrame(frame);
      const start = window.scrollY;
      const distance = target - start;
      if (Math.abs(distance) < 2) return;
      animating = true;
      const prevBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / DURATION);
        window.scrollTo(0, start + distance * easeInOutCubic(t));
        if (t < 1) {
          frame = requestAnimationFrame(step);
        } else {
          root.style.scrollBehavior = prevBehavior;
          animating = false;
          lockUntil = performance.now() + COOLDOWN;
        }
      };
      frame = requestAnimationFrame(step);
    }

    /** Returns true if it handled the move. */
    function move(direction: 1 | -1): boolean {
      const y = window.scrollY;
      const vh = window.innerHeight;
      const list = stops();
      if (list.length === 0) return false;

      // Index of the stop we're at (or just past).
      let idx = 0;
      for (let i = 0; i < list.length; i++) {
        if (list[i].top <= y + 4) idx = i;
      }
      const current = list[idx];

      // A section only a little taller than the screen still counts as one stop.
      // Anything taller moves inside itself, and never past its own edge.
      if (current.height > vh + 96) {
        const limit =
          direction === 1 ? current.top + current.height - vh : current.top;
        const atEdge =
          direction === 1 ? y >= limit - 8 : y <= current.top + 8;
        if (!atEdge) {
          const step = Math.round(vh * 0.72);
          const next = direction === 1 ? y + step : y - step;
          const target =
            direction === 1 ? Math.min(limit, next) : Math.max(limit, next);
          animateTo(target);
          return true;
        }
      }

      // Between stops (e.g. arrived by an anchor link): settle onto the right stop first.
      const onStop = Math.abs(current.top - y) <= 4;
      const target =
        direction === 1
          ? list[idx + 1]?.top
          : onStop
            ? list[idx - 1]?.top
            : current.top;
      if (target === undefined) return false;
      animateTo(target);
      return true;
    }

    function onWheel(event: WheelEvent) {
      if (!media.matches || event.ctrlKey) return;
      if (Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
      // Let scrollable inner areas (open menus, long lists) scroll themselves.
      const target = event.target;
      if (target instanceof Element && target.closest("[data-native-scroll]"))
        return;

      event.preventDefault();
      const now = performance.now();
      const delta = Math.abs(event.deltaY);
      const gap = now - lastWheel;
      lastWheel = now;
      if (delta < 1 || animating || now < lockUntil) return;
      // The tail of the same notch must not advance a second section.
      if (gestureSpent && gap <= NEW_GESTURE_MS) return;
      if (move(event.deltaY > 0 ? 1 : -1)) gestureSpent = true;
    }

    function onKey(event: KeyboardEvent) {
      if (!media.matches || event.defaultPrevented) return;
      const el = event.target as HTMLElement | null;
      if (
        el &&
        (el.isContentEditable ||
          /^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY)$/.test(el.tagName))
      )
        return;
      const dir =
        KEYS_DOWN.has(event.key) && !event.shiftKey
          ? 1
          : KEYS_UP.has(event.key) || (event.key === " " && event.shiftKey)
            ? -1
            : 0;
      if (dir === 0) return;
      if (animating) {
        event.preventDefault();
        return;
      }
      if (move(dir)) event.preventDefault();
    }

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      root.style.scrollBehavior = previousScrollBehavior;
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return null;
}
