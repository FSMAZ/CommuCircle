import { ArrowRight, Clock, MapPin } from "lucide-react";
import * as React from "react";

import { cn } from "../lib/utils";
import { Avatar } from "./avatar";
import { Badge } from "./badge";
import { Card, CardContent, CardFooter, CardHeader } from "./card";
import { VerificationBadge, type VerificationLevel } from "./verification-badge";

export type RideCardProps = {
  from: string;
  to: string;
  departureLabel: string;
  seatsLeft: number;
  priceLabel?: string;
  driverName: string;
  driverAvatarUrl?: string;
  verification?: VerificationLevel;
  companyName?: string;
  onSelect?: () => void;
  className?: string;
};

export function RideCard({
  from,
  to,
  departureLabel,
  seatsLeft,
  priceLabel,
  driverName,
  driverAvatarUrl,
  verification,
  companyName,
  onSelect,
  className,
}: RideCardProps) {
  return (
    <Card
      interactive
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
      <CardHeader className="flex flex-row items-start justify-between gap-[var(--space-3)]">
        <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-2)]">
          <div className="flex items-center gap-[var(--space-2)] text-[length:var(--text-base)] font-[number:var(--font-weight-medium)] text-[var(--color-fg)]">
            <MapPin className="size-4 shrink-0 text-[var(--color-brand)]" aria-hidden />
            <span className="truncate">{from}</span>
            <ArrowRight className="size-4 shrink-0 text-[var(--color-fg-muted)]" aria-hidden />
            <span className="truncate">{to}</span>
          </div>
          <div className="flex items-center gap-[var(--space-2)] text-[length:var(--text-sm)] text-[var(--color-fg-secondary)]">
            <Clock className="size-4 shrink-0" aria-hidden />
            <span>{departureLabel}</span>
          </div>
        </div>
        {priceLabel ? (
          <p className="shrink-0 font-[family-name:var(--font-display)] text-[length:var(--text-lg)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
            {priceLabel}
          </p>
        ) : null}
      </CardHeader>
      <CardContent className="flex items-center gap-[var(--space-3)]">
        <Avatar
          src={driverAvatarUrl}
          alt={driverName}
          fallback={driverName.slice(0, 1)}
          size="md"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-1)]">
          <div className="flex flex-wrap items-center gap-[var(--space-2)]">
            <span className="truncate text-[length:var(--text-sm)] font-[number:var(--font-weight-medium)]">
              {driverName}
            </span>
            {verification ? (
              <VerificationBadge level={verification} showLabel={false} />
            ) : null}
          </div>
          {companyName ? (
            <span className="truncate text-[length:var(--text-xs)] text-[var(--color-fg-muted)]">
              {companyName}
            </span>
          ) : null}
        </div>
      </CardContent>
      <CardFooter>
        <Badge variant={seatsLeft <= 1 ? "warning" : "neutral"}>
          {seatsLeft} seat{seatsLeft === 1 ? "" : "s"} left
        </Badge>
      </CardFooter>
    </Card>
  );
}
