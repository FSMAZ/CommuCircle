"use client";

import { motion, useReducedMotion } from "framer-motion";

export type FaqItem = { q: string; a: string };

export function FaqList({ items }: { items: readonly FaqItem[] }) {
  const reduce = useReducedMotion();

  return (
    <div className="flex flex-col border-t border-[var(--color-border)]">
      {items.map((item, index) => (
        <motion.details
          key={item.q}
          className="group border-b border-[var(--color-border)] py-[var(--space-2)]"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{
            duration: 0.4,
            delay: index * 0.04,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <summary className="flex min-h-[var(--touch-min)] cursor-pointer list-none items-center justify-between gap-[var(--space-4)] py-[var(--space-3)] text-[length:var(--text-lg)] font-[number:var(--font-weight-medium)] text-[var(--color-fg)] marker:content-none [&::-webkit-details-marker]:hidden">
            <span>{item.q}</span>
            <span
              className="shrink-0 text-[length:var(--text-xl)] text-[var(--color-brand)] transition-[var(--transition-transform)] group-open:rotate-45"
              aria-hidden
            >
              +
            </span>
          </summary>
          <p className="pb-[var(--space-5)] pr-[var(--space-8)] text-[length:var(--text-md)] leading-[var(--leading-md)] text-[var(--color-fg-secondary)] md:text-[length:var(--text-lg)] md:leading-[var(--leading-lg)]">
            {item.a}
          </p>
        </motion.details>
      ))}
    </div>
  );
}
