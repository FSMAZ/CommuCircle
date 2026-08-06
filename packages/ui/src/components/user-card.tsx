import * as React from "react";

import { cn } from "../lib/utils";
import { Avatar } from "./avatar";
import { Card, CardContent } from "./card";
import { VerificationBadge, type VerificationLevel } from "./verification-badge";

export type UserCardProps = {
  name: string;
  subtitle?: string;
  avatarUrl?: string;
  verification?: VerificationLevel;
  meta?: React.ReactNode;
  onSelect?: () => void;
  className?: string;
};

export function UserCard({
  name,
  subtitle,
  avatarUrl,
  verification,
  meta,
  onSelect,
  className,
}: UserCardProps) {
  return (
    <Card
      interactive={Boolean(onSelect)}
      className={cn("w-full", className)}
      onClick={onSelect}
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onKeyDown={
        onSelect
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect();
              }
            }
          : undefined
      }
    >
      <CardContent className="flex items-center gap-[var(--space-3)] p-[var(--space-4)]">
        <Avatar src={avatarUrl} alt={name} fallback={name.slice(0, 1)} size="lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-1)]">
          <div className="flex flex-wrap items-center gap-[var(--space-2)]">
            <span className="truncate font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
              {name}
            </span>
            {verification ? <VerificationBadge level={verification} /> : null}
          </div>
          {subtitle ? (
            <span className="truncate text-[length:var(--text-sm)] text-[var(--color-fg-secondary)]">
              {subtitle}
            </span>
          ) : null}
          {meta}
        </div>
      </CardContent>
    </Card>
  );
}
