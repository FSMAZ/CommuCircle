"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { signInReturningHere } from "@/features/auth/session";
import { routes } from "@/constants/routes";
import { getMe } from "@/features/auth/api";
import { isProductPreLaunch } from "@/hooks/use-launch-state";

type LaunchGateProps = {
  children: ReactNode;
};

/**
 * Hard gate for all post-launch product surfaces (dashboards, discovery,
 * routes, maps-lab, ride requests). While the product is pre-launch, signed-in
 * members are sent to the pre-launch welcome window — so LIVE only ever exposes
 * the 3-step join + welcome (and the separate /admin panel). Once launched
 * (calendar date, or authorized preview on local/dev), children render.
 *
 * Uses server-resolved `me.launch`, which honours COMMUCIRCLE_LAUNCH_PREVIEW_*.
 */
export function LaunchGate({ children }: LaunchGateProps) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await getMe();
        if (cancelled) return;
        if (isProductPreLaunch(me.launch)) {
          router.replace(routes.preLaunchWelcome);
          return;
        }
        setAllowed(true);
      } catch {
        if (!cancelled) router.replace(signInReturningHere());
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (!allowed) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-[15px] text-[var(--color-fg-muted)]">
          Just a moment…
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
