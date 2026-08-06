import type { ReactNode } from "react";

export default function PlannerLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-svh bg-[var(--color-bg)]">{children}</div>;
}
