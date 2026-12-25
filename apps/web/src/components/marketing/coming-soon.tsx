import { ArrowRight, Hourglass } from "lucide-react";
import Link from "next/link";

import { routes } from "@/constants/routes";

/** Small label for services that aren't open yet. */
export function ComingSoonTag() {
  return (
    <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#fdf0d2] px-3.5 text-[13px] font-semibold text-[#8a5a00]">
      <Hourglass className="size-3.5" />
      Coming soon
    </span>
  );
}

/** Takes the place of a service's form until the service opens. */
export function ComingSoonCard({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-[1.75rem] bg-[var(--color-bg-elevated)] p-4 shadow-[0_30px_60px_-30px_rgba(2,88,51,0.5)] ring-1 ring-[var(--color-border)] md:flex-row md:items-center md:p-5">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#fdf0d2] text-[#8a5a00]">
        <Hourglass className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-[family-name:var(--font-display)] text-[17px] font-bold text-[var(--cc-color-1)]">
          {title}
        </p>
        <p className="mt-0.5 text-[14.5px] leading-snug text-[var(--color-fg-secondary)]">
          {body}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <ComingSoonButton />
        <Link
          href={routes.findRide}
          className="inline-flex h-12 items-center gap-2 rounded-full px-4 text-[15px] font-semibold text-[var(--cc-color-1)] transition-colors hover:bg-[var(--color-bg-muted)]"
        >
          Find a ride for now
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </div>
  );
}

/** Looks like the page's main button, but there is nothing to press yet. */
export function ComingSoonButton({ light }: { light?: boolean }) {
  return (
    <span
      className={
        light
          ? "inline-flex h-12 items-center gap-2 rounded-full bg-white/15 px-6 text-[15px] font-semibold text-white"
          : "inline-flex h-12 items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--cc-color-1)_10%,transparent)] px-6 text-[15px] font-semibold text-[var(--cc-color-1)]"
      }
    >
      <Hourglass className="size-4" />
      Coming soon
    </span>
  );
}
