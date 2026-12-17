"use client";

import { useEffect } from "react";

/**
 * When a form error appears off-screen (common on phones, where the button
 * is far below the message), scroll it into view so nobody thinks the app
 * froze. Watches for any new or changed `role="alert"` element.
 */
export function AlertIntoView() {
  useEffect(() => {
    const seen = new WeakMap<Element, string>();
    const reveal = (el: Element) => {
      const text = (el.textContent ?? "").trim();
      if (!text || seen.get(el) === text) return;
      seen.set(el, text);
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      const offscreen = r.top < 0 || r.bottom > window.innerHeight;
      if (offscreen) el.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    const scan = (root: ParentNode) => {
      if (root instanceof Element && root.getAttribute("role") === "alert")
        reveal(root);
      root.querySelectorAll?.('[role="alert"]').forEach(reveal);
    };
    const observer = new MutationObserver((records) => {
      for (const rec of records) {
        const target =
          rec.target instanceof Element ? rec.target : rec.target.parentElement;
        const alert = target?.closest('[role="alert"]');
        if (alert) reveal(alert);
        rec.addedNodes.forEach((node) => {
          if (node instanceof Element) scan(node);
        });
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, []);
  return null;
}
