import * as React from "react";

import { cn } from "../lib/utils";

export type SkeletonProps = React.HTMLAttributes<HTMLDivElement>;

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-muted)]",
        className,
      )}
      {...props}
    />
  );
}

export function SkeletonText({
  lines = 3,
  className,
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-[var(--space-2)]", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn(
            "h-[var(--space-3)] w-full",
            i === lines - 1 && "w-2/3",
          )}
        />
      ))}
    </div>
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-[var(--space-4)]",
        className,
      )}
    >
      <div className="flex items-center gap-[var(--space-3)]">
        <Skeleton className="size-10 rounded-[var(--radius-full)]" />
        <div className="flex flex-1 flex-col gap-[var(--space-2)]">
          <Skeleton className="h-[var(--space-3)] w-1/2" />
          <Skeleton className="h-[var(--space-2)] w-1/3" />
        </div>
      </div>
      <SkeletonText lines={2} />
    </div>
  );
}
