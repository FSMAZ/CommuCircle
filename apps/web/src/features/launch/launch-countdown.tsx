"use client";

import { motion, useReducedMotion } from "framer-motion";

import { getCountdownParts } from "@/config/launch";

const ease = [0.22, 1, 0.36, 1] as const;

type LaunchCountdownProps = {
  msUntilLaunch: number;
  launched: boolean;
};

function CountdownCell({
  label,
  value,
  launched,
}: {
  label: string;
  value: number;
  launched: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center rounded-2xl border border-[color-mix(in_srgb,var(--color-brand)_18%,transparent)] bg-[color-mix(in_srgb,var(--color-bg-elevated)_92%,white)] px-2 py-5 shadow-[0_8px_32px_rgb(2_88_51/0.06)] backdrop-blur-sm sm:px-4 sm:py-6">
      <span
        className="font-[family-name:var(--font-display)] text-[clamp(2rem,6vw,3.25rem)] font-bold leading-none tabular-nums tracking-tight text-[var(--color-brand)]"
        aria-live="polite"
      >
        {launched ? "00" : String(value).padStart(2, "0")}
      </span>
      <span className="mt-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--color-fg-muted)] sm:text-[11px]">
        {label}
      </span>
    </div>
  );
}

export function LaunchCountdown({ msUntilLaunch, launched }: LaunchCountdownProps) {
  const reduce = useReducedMotion();
  const parts = getCountdownParts(msUntilLaunch);

  return (
    <motion.div
      className="w-full"
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.15, ease }}
    >
      <div
        className="grid grid-cols-4 gap-2 sm:gap-3"
        role="timer"
        aria-label={launched ? "CommuCircle has launched" : "Countdown to launch"}
      >
        <CountdownCell label="Days" value={parts.days} launched={launched} />
        <CountdownCell label="Hours" value={parts.hours} launched={launched} />
        <CountdownCell label="Minutes" value={parts.minutes} launched={launched} />
        <CountdownCell label="Seconds" value={parts.seconds} launched={launched} />
      </div>
    </motion.div>
  );
}
