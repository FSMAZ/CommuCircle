"use client";

import { Button } from "@commucircle/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { AuthGate } from "@/features/auth/auth-gate";
import { getMe, logoutAccount } from "@/features/auth/api";
import { routes } from "@/constants/routes";

function ReadyContent() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void getMe()
      .then((me) => {
        if (me.hasVehicle === false) {
          router.replace(
            me.detailsSetupCompleted
              ? routes.riderDashboard
              : routes.detailsSetup,
          );
          return;
        }
        if (me.hasVehicle === true) {
          router.replace(
            me.detailsSetupCompleted
              ? routes.driverDashboard
              : routes.detailsSetup,
          );
          return;
        }
        setReady(true);
      })
      .catch(() => setReady(true));
  }, [router]);

  async function onLogout() {
    setBusy(true);
    try {
      await logoutAccount();
    } catch {
      // still clear local navigation
    }
    router.replace(routes.signIn);
  }

  if (!ready) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-[15px] text-[var(--color-fg-muted)]">Just a moment…</p>
      </div>
    );
  }

  return (
    <AuthShell
      title="You’re ready"
      subtitle="Your circle starts with trust. Membership opens with care. We’ll meet you there."
    >
      <div className="flex flex-col gap-4">
        <Button asChild size="lg" className="w-full">
          <Link href={routes.home}>Explore CommuCircle</Link>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="w-full"
          disabled={busy}
          onClick={() => void onLogout()}
        >
          {busy ? "Signing out…" : "Sign out"}
        </Button>
      </div>
    </AuthShell>
  );
}

export function ReadyPage() {
  return (
    <AuthGate expectStep="ready">
      <ReadyContent />
    </AuthGate>
  );
}
