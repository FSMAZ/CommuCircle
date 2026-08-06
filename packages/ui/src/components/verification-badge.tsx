import { BadgeCheck, Building2, ShieldCheck } from "lucide-react";
import * as React from "react";

import { cn } from "../lib/utils";
import { Badge, type BadgeProps } from "./badge";

export type VerificationLevel = "community" | "identity" | "company";

const config: Record<
  VerificationLevel,
  { label: string; icon: React.ReactNode; variant: BadgeProps["variant"] }
> = {
  community: {
    label: "Community",
    icon: <BadgeCheck aria-hidden />,
    variant: "brand",
  },
  identity: {
    label: "Verified",
    icon: <ShieldCheck aria-hidden />,
    variant: "success",
  },
  company: {
    label: "Company",
    icon: <Building2 aria-hidden />,
    variant: "info",
  },
};

export type VerificationBadgeProps = {
  level: VerificationLevel;
  className?: string;
  showLabel?: boolean;
};

export function VerificationBadge({
  level,
  className,
  showLabel = true,
}: VerificationBadgeProps) {
  const item = config[level];
  return (
    <Badge
      variant={item.variant}
      className={cn("gap-[var(--space-1)]", className)}
      title={item.label}
    >
      {item.icon}
      {showLabel ? <span>{item.label}</span> : <span className="sr-only">{item.label}</span>}
    </Badge>
  );
}
