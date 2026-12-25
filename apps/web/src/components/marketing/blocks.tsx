"use client";

import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ComingSoonButton } from "@/components/marketing/coming-soon";
import { Reveal } from "@/components/marketing/reveal";
import { Eyebrow, Heading, Screen, Wrap } from "@/components/marketing/screen";

/** Green ticks down the left. */
export function CheckList({
  items,
  className = "short:mt-5 short:space-y-2.5 mt-7 space-y-3",
}: {
  items: readonly ReactNode[];
  className?: string;
}) {
  return (
    <ul
      className={`${className} text-[15.5px] text-[var(--color-fg-secondary)]`}
    >
      {items.map((line, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[var(--cc-color-3)] text-white">
            <Check className="size-3" strokeWidth={3} />
          </span>
          <span>{line}</span>
        </li>
      ))}
    </ul>
  );
}

/** A quiet line with a green rule beside it. */
export function SideNote({ children }: { children: ReactNode }) {
  return (
    <p className="short:mt-5 mt-7 border-l-[3px] border-[var(--cc-color-2)] pl-4 text-[15.5px] leading-relaxed text-[var(--color-fg-secondary)]">
      {children}
    </p>
  );
}

/** The dark green section that closes most pages. */
export function ClosingBand({
  id = "start",
  eyebrow,
  title,
  body,
  primary,
  secondary,
  comingSoon = false,
}: {
  id?: string;
  eyebrow: string;
  title: ReactNode;
  body: ReactNode;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
  /** The service isn't open yet, so the main button says so. */
  comingSoon?: boolean;
}) {
  return (
    <Screen id={id} className="bg-[var(--cc-color-1)]">
      <svg
        aria-hidden
        viewBox="0 0 1440 700"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <path
          d="M-40 560 C 260 470, 420 620, 720 520 S 1180 300, 1500 360"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="2"
          strokeDasharray="4 14"
          fill="none"
        />
        <path
          d="M-60 140 C 300 60, 520 240, 820 170 S 1260 60, 1500 140"
          stroke="rgba(255,255,255,0.04)"
          strokeWidth="60"
          fill="none"
        />
      </svg>
      <Wrap className="relative text-center">
        <Reveal className="mx-auto max-w-2xl">
          <Eyebrow light>{eyebrow}</Eyebrow>
          <Heading light>{title}</Heading>
          <p className="mx-auto mt-5 max-w-lg text-[17px] leading-relaxed text-white/75">
            {body}
          </p>
          <div className="short:mt-7 mt-9 flex flex-wrap justify-center gap-3">
            {comingSoon ? (
              <ComingSoonButton light />
            ) : (
              <Link
                href={primary.href}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[var(--cc-color-1)] transition-colors hover:bg-[var(--cc-color-2)]"
              >
                {primary.label}
                <ArrowRight className="size-4" />
              </Link>
            )}
            {secondary ? (
              <Link
                href={secondary.href}
                className="inline-flex h-12 items-center rounded-full border border-white/30 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-white/10"
              >
                {secondary.label}
              </Link>
            ) : null}
          </div>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

/** A soft blob behind a card. */
export function Blob({ variant = 0 }: { variant?: 0 | 1 }) {
  return (
    <div
      aria-hidden
      className={
        variant === 0
          ? "absolute -inset-6 rounded-[46%_54%_42%_58%/55%_45%_55%_45%] bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)]"
          : "absolute -inset-6 rounded-[58%_42%_55%_45%/45%_55%_45%_55%] bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)]"
      }
    />
  );
}

/** The white card shell used for product illustrations. */
export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative rounded-[2rem] bg-[var(--color-bg-elevated)] p-6 shadow-[0_40px_80px_-40px_rgba(2,88,51,0.5)] ring-1 ring-[var(--color-border)] ${className}`}
    >
      {children}
    </div>
  );
}
