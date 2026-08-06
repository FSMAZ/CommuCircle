import { Building2, Users } from "lucide-react";
import * as React from "react";

import { cn } from "../lib/utils";
import { Avatar } from "./avatar";
import { Badge } from "./badge";
import { Card, CardContent, CardHeader } from "./card";
import { VerificationBadge } from "./verification-badge";

export type CompanyCardProps = {
  name: string;
  industry?: string;
  memberCount?: number;
  logoUrl?: string;
  verified?: boolean;
  onSelect?: () => void;
  className?: string;
};

export function CompanyCard({
  name,
  industry,
  memberCount,
  logoUrl,
  verified = false,
  onSelect,
  className,
}: CompanyCardProps) {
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
      <CardHeader className="flex flex-row items-center gap-[var(--space-3)]">
        <Avatar
          src={logoUrl}
          alt={name}
          fallback={<Building2 className="size-5" aria-hidden />}
          size="lg"
          className="rounded-[var(--radius-md)]"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-1)]">
          <div className="flex flex-wrap items-center gap-[var(--space-2)]">
            <span className="truncate font-[family-name:var(--font-display)] text-[length:var(--text-lg)] font-[number:var(--font-weight-semibold)]">
              {name}
            </span>
            {verified ? <VerificationBadge level="company" /> : null}
          </div>
          {industry ? (
            <span className="truncate text-[length:var(--text-sm)] text-[var(--color-fg-secondary)]">
              {industry}
            </span>
          ) : null}
        </div>
      </CardHeader>
      {typeof memberCount === "number" ? (
        <CardContent>
          <Badge variant="neutral" className="gap-[var(--space-1)]">
            <Users className="size-3.5" aria-hidden />
            {memberCount} members
          </Badge>
        </CardContent>
      ) : null}
    </Card>
  );
}
