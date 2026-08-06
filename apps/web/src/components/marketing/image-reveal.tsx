"use client";

import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";

import { cn } from "@/lib/utils";

type ImageRevealProps = {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
};

export function ImageReveal({
  src,
  alt,
  className,
  sizes = "(max-width: 1024px) 100vw, 560px",
  priority = false,
}: ImageRevealProps) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={cn(
        "relative aspect-[4/3] overflow-hidden rounded-[var(--radius-lg)] shadow-[var(--elev-3)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]",
        className,
      )}
      whileHover={
        reduce
          ? undefined
          : { y: -4, boxShadow: "var(--elev-4)" }
      }
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div
        className="absolute inset-0"
        initial={reduce ? false : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
          loading={priority ? "eager" : "lazy"}
        />
      </motion.div>
    </motion.div>
  );
}
