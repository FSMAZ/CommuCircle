"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { getMe, refreshSession } from "@/features/auth/api";
import {
  pathAfterAuth,
  pathForNextStep,
  signInReturningHere,
} from "@/features/auth/session";
import { pathAfterOnboardingComplete } from "@/features/launch/launch-routing";
import {
  isProductLaunched,
  isProductPreLaunch,
} from "@/hooks/use-launch-state";
import { routes } from "@/constants/routes";
import type { MeResponse, NextStep } from "@/types/api";
import { ApiError } from "@/services/api/client";

type AuthGateProps = {
  children: ReactNode;
  expectStep?: NextStep | "ready" | "pre_launch_ready";
};

export function AuthGate({ children, expectStep }: AuthGateProps) {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    function routeFor(profile: MeResponse) {
      if (expectStep === "ready") {
        if (profile.nextStep !== "none") {
          router.replace(pathForNextStep(profile.nextStep));
          return false;
        }
        if (isProductPreLaunch(profile.launch)) {
          router.replace(routes.preLaunchWelcome);
          return false;
        }
        return true;
      }
      if (expectStep === "pre_launch_ready") {
        if (profile.nextStep !== "none") {
          router.replace(pathForNextStep(profile.nextStep));
          return false;
        }
        if (!profile.setupCompleted) {
          router.replace(routes.onboardingSetup);
          return false;
        }
        if (isProductLaunched(profile.launch)) {
          router.replace(pathAfterOnboardingComplete(profile));
          return false;
        }
        return true;
      }
      if (expectStep && profile.nextStep !== expectStep) {
        if (profile.nextStep === "none") {
          router.replace(pathAfterAuth(profile));
          return false;
        }
        router.replace(pathForNextStep(profile.nextStep));
        return false;
      }
      return true;
    }

    (async () => {
      try {
        let profile: MeResponse;
        try {
          profile = await getMe();
        } catch (error) {
          if (!(error instanceof ApiError) || error.status !== 401) throw error;
          await refreshSession();
          profile = await getMe();
        }
        if (cancelled) return;
        if (!routeFor(profile)) return;
        setMe(profile);
        setReady(true);
      } catch {
        // Remember where they were heading, so signing in lands them back here.
        if (!cancelled) router.replace(signInReturningHere());
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [expectStep, router]);

  if (!ready || !me) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[var(--color-bg)]">
        <p className="text-[15px] text-[var(--color-fg-muted)]">
          Just a moment…
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
