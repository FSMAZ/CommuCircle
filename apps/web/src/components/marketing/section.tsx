import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type SectionProps = {
  id?: string;
  children: ReactNode;
  className?: string;
  narrow?: boolean;
  as?: "section" | "div";
  /** Soft ambient wash behind content */
  shade?: "none" | "soft" | "warm" | "deep";
};

const shadeClass = {
  none: "",
  soft: "bg-[var(--shade-soft)]",
  warm: "bg-[var(--shade-warm)]",
  deep: "bg-[var(--shade-deep)]",
} as const;

export function Section({
  id,
  children,
  className,
  narrow = false,
  as: Tag = "section",
  shade = "none",
}: SectionProps) {
  return (
    <Tag
      id={id}
      className={cn(
        "relative scroll-mt-[var(--nav-height)] overflow-x-clip px-[var(--space-page-x)] py-[var(--space-16)] md:px-[var(--space-page-x-md)] md:py-[var(--space-20)]",
        shadeClass[shade],
        className,
      )}
    >
      {shade !== "none" ? (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--color-brand)_10%,transparent),transparent_70%)]"
          aria-hidden
        />
      ) : null}
      <div
        className={cn(
          "relative mx-auto w-full",
          narrow ? "max-w-[var(--container-md)]" : "max-w-[var(--container-lg)]",
        )}
      >
        {children}
      </div>
    </Tag>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "start",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "start" | "center";
}) {
  return (
    <div
      className={cn(
        "mb-[var(--space-10)] flex max-w-[40rem] flex-col gap-[var(--space-4)]",
        align === "center" && "mx-auto items-center text-center",
      )}
    >
      {eyebrow ? (
        <p className="text-[length:var(--text-sm)] font-[number:var(--font-weight-semibold)] text-[var(--color-brand)]">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="font-[family-name:var(--font-display)] text-[length:var(--text-2xl)] font-[number:var(--font-weight-semibold)] leading-[var(--leading-2xl)] text-[var(--color-fg)] md:text-[length:var(--text-3xl)] md:leading-[var(--leading-3xl)]">
        {title}
      </h2>
      {description ? (
        <p className="text-[length:var(--text-lg)] leading-[var(--leading-lg)] text-[var(--color-fg-secondary)]">
          {description}
        </p>
      ) : null}
    </div>
  );
}
