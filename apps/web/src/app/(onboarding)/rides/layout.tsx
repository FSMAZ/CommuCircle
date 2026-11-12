import type { ReactNode } from "react";

import { LaunchGate } from "@/features/launch/launch-gate";

/**
 * Ride discovery / requests are post-launch product surfaces. Gate them so the
 * pre-launch site only exposes the join + welcome window.
 */
export default function RidesLayout({ children }: { children: ReactNode }) {
  return <LaunchGate>{children}</LaunchGate>;
}
