"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { APP_NAME, APP_TAGLINE } from "@/constants/app";

/**
 * Non-product sample surface for Epic 00 foundation.
 * No authentication or commute features.
 */
export function FoundationHome() {
  const reduceMotion = useReducedMotion();

  return (
    <motion.section
      className="flex flex-1 flex-col justify-between gap-10"
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.28, ease: "easeOut" }}
    >
      <div className="space-y-4">
        <p className="text-ink-muted text-sm font-medium tracking-wide">
          Project foundation
        </p>
        <h1 className="font-display text-ink text-3xl leading-tight font-semibold tracking-tight md:text-[34px]">
          {APP_NAME}
        </h1>
        <p className="text-ink-secondary max-w-md text-lg">{APP_TAGLINE}</p>
        <p className="text-ink-muted max-w-md text-sm">
          Trust is the product. Community is the product. The ride is the
          outcome. Feature work starts after this shell.
        </p>
      </div>

      <div className="border-line bg-canvas/95 sticky bottom-0 -mx-4 border-t px-4 py-4 backdrop-blur-sm md:static md:mx-0 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
        <Button type="button" className="w-full md:w-auto" disabled>
          Continue
          <ArrowRight aria-hidden />
        </Button>
        <p className="text-ink-muted mt-2 text-xs">
          Primary actions stay thumb-reachable on mobile.
        </p>
      </div>
    </motion.section>
  );
}
