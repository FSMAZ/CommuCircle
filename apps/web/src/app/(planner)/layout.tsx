import type { ReactNode } from "react";

import { LaunchGate } from "@/features/launch/launch-gate";

export default function PlannerLayout({ children }: { children: ReactNode }) {
  return (
    <LaunchGate>
      <div className="h-[100dvh] max-h-[100dvh] overflow-hidden bg-[var(--color-bg)] lg:h-auto lg:max-h-none lg:overflow-visible">
        {children}
      </div>
    </LaunchGate>
  );
}
