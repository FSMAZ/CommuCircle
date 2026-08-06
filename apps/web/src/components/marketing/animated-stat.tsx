"use client";

import {
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { useEffect, useRef } from "react";

type AnimatedStatProps = {
  value: number;
  suffix?: string;
  prefix?: string;
  label: string;
  decimals?: number;
};

export function AnimatedStat({
  value,
  suffix = "",
  prefix = "",
  label,
  decimals = 0,
}: AnimatedStatProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const reduce = useReducedMotion();
  const motionValue = useMotionValue(0);
  const spring = useSpring(motionValue, { stiffness: 60, damping: 20 });
  const displayRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (inView) {
      motionValue.set(value);
    }
  }, [inView, motionValue, value]);

  useEffect(() => {
    if (reduce) {
      if (displayRef.current) {
        displayRef.current.textContent = `${prefix}${value.toFixed(decimals)}${suffix}`;
      }
      return;
    }
    const unsub = spring.on("change", (latest) => {
      if (displayRef.current) {
        displayRef.current.textContent = `${prefix}${latest.toFixed(decimals)}${suffix}`;
      }
    });
    return unsub;
  }, [spring, prefix, suffix, decimals, reduce, value]);

  return (
    <motion.div
      ref={ref}
      className="flex flex-col gap-[var(--space-2)]"
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <p className="font-[family-name:var(--font-display)] text-[length:var(--text-3xl)] font-[number:var(--font-weight-semibold)] leading-[var(--leading-3xl)] text-[var(--color-brand)]">
        <span ref={displayRef}>
          {prefix}
          {reduce ? value.toFixed(decimals) : "0"}
          {suffix}
        </span>
      </p>
      <p className="text-[length:var(--text-md)] leading-[var(--leading-md)] text-[var(--color-fg-secondary)]">
        {label}
      </p>
    </motion.div>
  );
}
