"use client";

import { useEffect } from "react";

/**
 * Laptop/desktop "one scroll = one section" flow for pages wrapped in
 * `[data-snap-page]` with `[data-snap-section]` children.
 *
 * - Only runs on screens ≥1024px wide and ≥560px tall, and never when the
 *   visitor prefers reduced motion. Phones and tablets keep native scrolling.
 * - A section taller than the screen scrolls natively until its edge, then
 *   the next wheel step moves on.
 * - One gesture = one section, whatever the device. A mouse notch, a touchpad
 *   swipe and its long inertia tail all count as a single gesture.
 * - A new gesture is a pause in the wheel stream or a sudden harder push.
 * - Holding the scroll going (spinning a mouse wheel, a long steady drag) keeps
 *   moving one section at a time after each cooldown, so it never gets stuck.
 *   Inertia can't trigger this because inertia always slows down.
 */
const DURATION = 650;
/** Quiet time after a move finishes before anything can move again. */
const COOLDOWN = 380;
/** Gap in the wheel stream that always starts a new gesture. */
const NEW_GESTURE_MS = 200;
/** Steady (not slowing) wheel events needed to count as deliberate continued scrolling. */
const SUSTAIN_EVENTS = 4;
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
    let lastDelta = 0;
    /** The current gesture has already moved a section. */
    let gestureSpent = false;
    /** Consecutive wheel events that did not slow down. */
    let steady = 0;
    let frame = 0;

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

      // Inside a section taller than the screen: let native scroll reach its edge first.
      if (current.height > vh + 8) {
        const atBottom = y + vh >= current.top + current.height - 4;
        const atTop = y <= current.top + 4;
        if ((direction === 1 && !atBottom) || (direction === -1 && !atTop))
          return false;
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

      const now = performance.now();
      const delta = Math.abs(event.deltaY);
      const gap = now - lastWheel;
      const newGesture = gap > NEW_GESTURE_MS || delta > lastDelta * 1.8 + 6;
      steady =
        gap <= NEW_GESTURE_MS && delta >= lastDelta * 0.97 ? steady + 1 : 0;
      lastWheel = now;
      lastDelta = delta;
      if (newGesture) gestureSpent = false;

      // Mid-move or cooling down: swallow everything so nothing piles up.
      if (animating || now < lockUntil) {
        event.preventDefault();
        return;
      }
      if (delta < 1) return;
      if (gestureSpent && steady < SUSTAIN_EVENTS) {
        // Tail of a gesture that already moved a section (e.g. touchpad inertia).
        event.preventDefault();
        return;
      }
      if (move(event.deltaY > 0 ? 1 : -1)) {
        event.preventDefault();
        gestureSpent = true;
        steady = 0;
      }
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
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return null;
}
