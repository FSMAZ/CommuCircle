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
 * - The glide starts immediately. After it lands, the next notch moves
 *   again. Only a brief tail of the same gesture is ignored, so the wheel
 *   does not sit dead.
 * - A section much taller than the screen eases inside itself, and stops at
 *   its own edge. The next gesture continues.
 */
const DURATION = 640;
/** Ignore only the small leftover deltas right after a glide. */
const INERTIA_MS = 160;
const KEYS_DOWN = new Set(["PageDown", "ArrowDown", " "]);
const KEYS_UP = new Set(["PageUp", "ArrowUp"]);

/** Starts moving at once, then settles. Avoids the pause at the top of ease-in. */
function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

export function SectionScroller() {
  useEffect(() => {
    const media = window.matchMedia(
      "(min-width: 1024px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)",
    );
    const root = document.documentElement;

    let animating = false;
    let inertiaUntil = 0;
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
        window.scrollTo(0, start + distance * easeOutCubic(t));
        if (t < 1) {
          frame = requestAnimationFrame(step);
        } else {
          root.style.scrollBehavior = prevBehavior;
          animating = false;
          inertiaUntil = performance.now() + INERTIA_MS;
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
      // Anything much taller moves inside itself, and never past its own edge.
      if (current.height > vh * 1.45) {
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
      const delta = event.deltaY;
      // While the page is gliding, and for a short moment after it lands,
      // ignore the rest of the same gesture. The next notch moves straight away.
      if (Math.abs(delta) < 1 || animating || performance.now() < inertiaUntil)
        return;
      move(delta > 0 ? 1 : -1);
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
