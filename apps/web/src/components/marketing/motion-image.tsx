"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import Image from "next/image";
import { useRef, type ReactNode } from "react";

import { cn } from "@/lib/utils";

type Reveal = "up" | "left" | "right" | "circle";

const hidden: Record<Reveal, string> = {
  up: "inset(16% 0% 0% 0%)",
  left: "inset(0% 16% 0% 0%)",
  right: "inset(0% 0% 0% 16%)",
  circle: "circle(42% at 50% 50%)",
};
const shown: Record<Reveal, string> = {
  up: "inset(0% 0% 0% 0%)",
  left: "inset(0% 0% 0% 0%)",
  right: "inset(0% 0% 0% 0%)",
  circle: "circle(75% at 50% 50%)",
};

type MotionImageProps = {
  src: string;
  alt: string;
  /** Classes for the frame: size and shape (radius, aspect, height). */
  className?: string;
  imgClassName?: string;
  sizes?: string;
  reveal?: Reveal;
  /** Parallax travel in % of frame height (0 turns it off). */
  parallax?: number;
  priority?: boolean;
};

/**
 * Photo frame that unveils itself when it scrolls into view (a wipe or an
 * opening circle), lets the photo settle from a slight zoom, then drifts a
 * little against the scroll for depth.
 */
export function MotionImage({
  src,
  alt,
  className,
  imgClassName,
  sizes = "(max-width: 1024px) 100vw, 600px",
  reveal = "up",
  parallax = 6,
  priority = false,
}: MotionImageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useSpring(
    useTransform(scrollYProgress, [0, 1], [`-${parallax}%`, `${parallax}%`]),
    { stiffness: 42, damping: 18, mass: 0.7 },
  );

  // Viewport detection lives on the outer frame: a fully clipped element never
  // counts as "in view", so the clip is applied to an inner layer instead.
  return (
    <motion.div
      ref={ref}
      className={cn("group/img relative overflow-hidden", className)}
      initial={reduce ? false : "hidden"}
      whileInView="shown"
      viewport={{ once: true, amount: 0.25 }}
    >
      <motion.div
        className="absolute inset-0"
        variants={{
          hidden: { clipPath: hidden[reveal] },
          shown: { clipPath: shown[reveal] },
        }}
        transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.div
          className="absolute inset-x-0 -inset-y-[8%]"
          style={reduce || parallax === 0 ? undefined : { y }}
        >
          <motion.div
            className="relative h-full w-full"
            variants={{ hidden: { scale: 1.05 }, shown: { scale: 1 } }}
            transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
          >
            <Image
              src={src}
              alt={alt}
              fill
              sizes={sizes}
              priority={priority}
              className={cn(
                "object-cover transition-transform duration-[1200ms] ease-out group-hover/img:scale-[1.04]",
                imgClassName,
              )}
            />
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

/** Gentle float for small cards that sit on top of photos. */
export function Float({
  children,
  className,
  delay = 0,
  distance = 6,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      animate={reduce ? undefined : { y: [0, -distance, 0] }}
      transition={{ duration: 5, delay, repeat: Infinity, ease: "easeInOut" }}
    >
      {children}
    </motion.div>
  );
}
