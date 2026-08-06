"use client";

import { Button } from "@commucircle/ui";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRef, type MouseEvent } from "react";

import { routes } from "@/constants/routes";

const ease = [0.22, 1, 0.36, 1] as const;

export function HomeBanner() {
  const reduce = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 40, damping: 18 });
  const sy = useSpring(my, { stiffness: 40, damping: 18 });
  const carX = useTransform(sx, [-0.5, 0.5], [-20, 20]);
  const carY = useTransform(sy, [-0.5, 0.5], [-15, 15]);

  function onMove(event: MouseEvent<HTMLDivElement>) {
    if (reduce || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    mx.set((event.clientX - rect.left) / rect.width - 0.5);
    my.set((event.clientY - rect.top) / rect.height - 0.5);
  }

  function onLeave() {
    mx.set(0);
    my.set(0);
  }

  return (
    <div
      ref={stageRef}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className="relative flex min-h-[90vh] flex-col items-center overflow-hidden px-4 pb-24 pt-32 md:px-8 md:pt-40"
    >
      {/* Hero Content (Centered, No backgrounds) */}
      <div className="relative z-20 flex w-full max-w-4xl flex-col items-center text-center">
        
        {/* Subtle Text Tag (Removed background pill) */}
        <motion.p
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease }}
          className="mb-4 text-sm font-semibold uppercase tracking-widest text-primary"
        >
          Built for real mornings
        </motion.p>

        <motion.h1
          className="font-display text-5xl font-bold leading-[1.05] tracking-tight text-foreground sm:text-6xl lg:text-7xl"
          initial={reduce ? false : { opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease }}
        >
          Trusted mobility for{" "}
          <span className="text-primary">everyday people</span>
        </motion.h1>

        <motion.p
          className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground md:text-xl"
          initial={reduce ? false : { opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease }}
        >
          Share your daily route with verified people from your company or
          campus, calm, human, and built for trust before the engine starts.
        </motion.p>

        <motion.div
          className="mt-10 flex w-full flex-col items-center justify-center gap-4 sm:flex-row"
          initial={reduce ? false : { opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease }}
        >
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link href={routes.safety}>Why it&apos;s safer</Link>
          </Button>
          <Button asChild size="lg" variant="secondary" className="w-full sm:w-auto">
            <Link href={routes.about}>Our story</Link>
          </Button>
        </motion.div>
      </div>

      {/* Hero Image & Floating Elements Stage */}
      <motion.div
        className="relative z-10 mx-auto mt-20 flex w-full max-w-5xl items-center justify-center"
        initial={reduce ? false : { opacity: 0, scale: 0.95, y: 40 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.4, ease }}
      >
        <motion.div
          className="relative flex h-full w-full items-center justify-center"
          style={reduce ? undefined : { x: carX, y: carY }}
        >
          <motion.div
            className="relative z-20 flex w-full items-center justify-center"
            animate={reduce ? undefined : { y: [0, -12, 0] }}
            transition={
              reduce
                ? undefined
                : {
                    duration: 5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }
            }
          >
            <Image
              src="/images/landing/Car_image.png"
              alt="Premium shared commute vehicle"
              width={900}
              height={520}
              priority
              className="h-auto w-full max-w-[700px] object-contain drop-shadow-[0_20px_40px_rgb(0,0,0,0.15)]"
            />
          </motion.div>

          {/* Floating Card: Trusted circle (Top Right) */}
          <motion.div
            className="absolute -right-4 top-10 z-30 hidden items-center gap-3 rounded-full border border-border/40 bg-background/80 px-4 py-3 shadow-lg backdrop-blur-md md:flex lg:-right-8 lg:top-16"
            whileHover={reduce ? undefined : { y: -5, scale: 1.02 }}
          >
            <div className="flex -space-x-3">
              {["A", "D", "S"].map((letter, i) => (
                <span
                  key={letter}
                  className="flex size-9 items-center justify-center rounded-full border-2 border-background bg-primary/10 text-xs font-semibold text-primary"
                  style={{ zIndex: 3 - i }}
                >
                  {letter}
                </span>
              ))}
            </div>
            <p className="pr-2 text-sm font-medium text-foreground">
              Trusted circle every morning
            </p>
          </motion.div>

        </motion.div>
      </motion.div>
    </div>
  );
}