"use client";

import { Bell, Home, Search, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { PremiumAtmosphere } from "@/components/app/premium-atmosphere";
import { APP_NAME } from "@/constants/app";
import { routes } from "@/constants/routes";
import { getMe, refreshSession } from "@/features/auth/api";
import { MemberProfilePanel } from "@/features/profile/member-profile-panel";
import { ApiError } from "@/services/api/client";

function ProfileGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        let me;
        try {
          me = await getMe();
        } catch (err) {
          if (!(err instanceof ApiError) || err.status !== 401) throw err;
          await refreshSession();
          me = await getMe();
        }
        void me;
        setOk(true);
      } catch {
        router.replace(routes.signIn);
      }
    })();
  }, [router]);

  if (!ok) {
    return (
      <div className="relative flex min-h-svh items-center justify-center bg-[var(--color-bg)]">
        <PremiumAtmosphere dense />
        <p className="relative z-10 text-[15px] text-[var(--color-fg-muted)]">
          Just a moment…
        </p>
      </div>
    );
  }

  return <>{children}</>;
}

function ProfileNav({ hasVehicle }: { hasVehicle: boolean }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[color-mix(in_srgb,var(--color-bg)_88%,transparent)] px-2 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] backdrop-blur-xl">
      <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
        <Link
          href={hasVehicle ? routes.driverDashboard : routes.riderDashboard}
          className="flex flex-col items-center gap-1 rounded-[14px] py-2 text-[var(--color-fg-muted)]"
        >
          <Home className="size-5" />
          <span className="text-[11px] font-medium">Home</span>
        </Link>
        <Link
          href={hasVehicle ? routes.dailyRoutes : routes.suggestedRides}
          className="flex flex-col items-center gap-1 rounded-[14px] py-2 text-[var(--color-fg-muted)]"
        >
          <Search className="size-5" />
          <span className="text-[11px] font-medium">
            {hasVehicle ? "Routes" : "Find"}
          </span>
        </Link>
        <Link
          href={routes.rideRequests}
          className="flex flex-col items-center gap-1 rounded-[14px] py-2 text-[var(--color-fg-muted)]"
        >
          <Bell className="size-5" />
          <span className="text-[11px] font-medium">Requests</span>
        </Link>
        <Link
          href={routes.riderProfile}
          className="flex flex-col items-center gap-1 rounded-[14px] bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] py-2 text-[var(--color-brand)]"
        >
          <UserRound className="size-5" />
          <span className="text-[11px] font-medium">Profile</span>
        </Link>
      </div>
    </nav>
  );
}

export function RiderProfilePage() {
  const [hasVehicle, setHasVehicle] = useState(false);

  useEffect(() => {
    void getMe()
      .then((me) => setHasVehicle(me.hasVehicle === true))
      .catch(() => undefined);
  }, []);

  return (
    <ProfileGate>
      <div className="relative min-h-svh bg-[var(--color-bg)]">
        <PremiumAtmosphere />
        <header className="relative z-20 flex items-center justify-between px-6 pt-[max(1.4rem,env(safe-area-inset-top))] sm:px-10">
          <p className="font-[family-name:var(--font-display)] text-[1.15rem] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
            {APP_NAME}
          </p>
        </header>
        <main className="relative z-10 mx-auto w-full max-w-lg px-5 pt-6 pb-28 sm:px-8">
          <MemberProfilePanel />
        </main>
        <ProfileNav hasVehicle={hasVehicle} />
      </div>
    </ProfileGate>
  );
}
