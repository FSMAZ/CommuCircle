"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { getMe, refreshSession } from "@/features/auth/api";
import { routes } from "@/constants/routes";
import type { MeResponse } from "@/types/api";
import { ApiError } from "@/services/api/client";

type AdminGateProps = {
  children: ReactNode;
};

/**
 * Client gate for admin pages. Backend AdminGuard is the real authorization;
 * this only routes non-admins away from the UI.
 */
export function AdminGate({ children }: AdminGateProps) {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [denied, setDenied] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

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

        if (profile.role !== "admin") {
          setDenied(true);
          router.replace(routes.home);
          return;
        }

        setMe(profile);
        setReady(true);
      } catch {
        if (!cancelled) router.replace(routes.signIn);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  if (denied) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[var(--color-bg)]">
        <p className="text-[15px] text-[var(--color-fg-muted)]">
          Admin access only.
        </p>
      </div>
    );
  }

  if (!ready || !me) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[var(--color-bg)]">
        <p className="text-[15px] text-[var(--color-fg-muted)]">
          Verifying admin access…
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
