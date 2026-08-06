"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Clock3,
  Home,
  MapPinned,
  Navigation,
  Search,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { PremiumAtmosphere } from "@/components/app/premium-atmosphere";
import { APP_NAME } from "@/constants/app";
import { routes } from "@/constants/routes";
import { getMe, refreshSession } from "@/features/auth/api";
import { fetchOnboardingDraft } from "@/features/onboarding/api";
import type { FixedSchedule } from "@/features/onboarding/types";
import { fetchRiderDashboard } from "@/features/rider-dashboard/dashboard-api";
import type { RiderDashboard } from "@/features/rider-dashboard/types";
import { ApiError } from "@/services/api/client";

const ease = [0.22, 1, 0.36, 1] as const;

function RiderGate({ children }: { children: ReactNode }) {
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
        if (me.hasVehicle === true) {
          router.replace(routes.driverDashboard);
          return;
        }
        if (me.hasVehicle !== false) {
          router.replace(
            me.nextStep === "none"
              ? routes.onboardingReady
              : routes.onboardingSetup,
          );
          return;
        }
        if (
          !me.setupCompleted &&
          !me.riderSetupCompleted &&
          me.nextStep !== "none" &&
          me.nextStep !== "rider_setup"
        ) {
          router.replace(routes.onboardingSetup);
          return;
        }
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

function DashboardFlow() {
  const reduce = useReducedMotion();
  const [data, setData] = useState<RiderDashboard | null>(null);
  const [schedules, setSchedules] = useState<FixedSchedule[]>([]);
  const [cityName, setCityName] = useState<string | null>(null);
  const [detailsSetupCompleted, setDetailsSetupCompleted] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const [dash, draft, me] = await Promise.all([
      fetchRiderDashboard(),
      fetchOnboardingDraft().catch(() => null),
      getMe().catch(() => null),
    ]);
    setData(dash);
    setSchedules(draft?.commutePrefs?.fixedSchedules ?? []);
    setCityName(draft?.commutePrefs?.cityName ?? null);
    setDetailsSetupCompleted(Boolean(me?.detailsSetupCompleted));
    return dash;
  }, []);

  useEffect(() => {
    void reload().catch((err) =>
      setError(err instanceof ApiError ? err.message : "Couldn’t load dashboard."),
    );
  }, [reload]);

  if (!data) {
    return (
      <div className="relative flex min-h-svh items-center justify-center bg-[var(--color-bg)]">
        <PremiumAtmosphere dense />
        <p className="relative z-10 text-[15px] text-[var(--color-fg-muted)]">
          {error ?? "Opening your commute…"}
        </p>
      </div>
    );
  }

  const ride = data.todayRide;
  const pickup = data.nextPickup;
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "long",
  });
  const todayShort = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][
    new Date().getDay()
  ]!;
  const firstName = data.rider.displayName.split(" ")[0] || "there";
  const isEmptyHome = !pickup && !schedules.length && !data.nearbyRoutes.length;

  if (!detailsSetupCompleted) {
    return (
      <div className="relative flex min-h-svh flex-col overflow-hidden bg-[var(--color-bg)]">
        <PremiumAtmosphere />
        <header className="relative z-20 flex items-center justify-between px-6 pt-[max(1.4rem,env(safe-area-inset-top))] sm:px-10">
          <p className="font-[family-name:var(--font-display)] text-[1.15rem] font-semibold tracking-[-0.03em] text-[var(--color-fg)]">
            {APP_NAME}
          </p>
          <p className="text-[12px] font-medium text-[var(--color-fg-muted)]">
            {firstName}
          </p>
        </header>
        <main className="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 pb-16 pt-10 sm:px-10">
          <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[var(--color-brand)]">
            Welcome
          </p>
          <h1 className="mt-4 font-[family-name:var(--font-display)] text-[2.4rem] font-semibold leading-[1.05] tracking-[-0.045em] text-[var(--color-fg)]">
            Next: verify your contact
          </h1>
          <p className="mt-5 max-w-[30ch] text-[16px] leading-relaxed text-[var(--color-fg-muted)]">
            Confirm phone and email so the person sharing seats can reach you
            after a seat is accepted. Routes come later when you search.
          </p>
          <div className="mt-10">
            <Button asChild size="lg" className="h-14 w-full text-[15px]">
              <Link href={routes.detailsSetup}>
                Continue setup
                <ArrowRight className="ml-2 size-4" />
              </Link>
            </Button>
          </div>
        </main>
      </div>
    );
  }

  if (isEmptyHome) {
    return (
      <div className="relative flex min-h-svh flex-col overflow-hidden bg-[var(--color-bg)]">
        <PremiumAtmosphere />

        <header className="relative z-20 flex items-center justify-between px-6 pt-[max(1.4rem,env(safe-area-inset-top))] sm:px-10">
          <motion.p
            className="font-[family-name:var(--font-display)] text-[1.15rem] font-semibold tracking-[-0.03em] text-[var(--color-fg)] sm:text-[1.3rem]"
            initial={reduce ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease }}
          >
            {APP_NAME}
          </motion.p>
          <motion.p
            className="text-[12px] font-medium text-[var(--color-fg-muted)]"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.12, duration: 0.5 }}
          >
            {firstName}
          </motion.p>
        </header>

        <main className="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 pb-16 pt-10 sm:px-10">
          <motion.p
            className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[var(--color-brand)]"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease }}
          >
            Join a commute
          </motion.p>
          <motion.h1
            className="mt-4 font-[family-name:var(--font-display)] text-[2.55rem] font-semibold leading-[1.05] tracking-[-0.045em] text-[var(--color-fg)] sm:text-[3rem]"
            initial={reduce ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.08, ease }}
          >
            Find a seat
            <br />
            <span className="text-[var(--color-brand)]">on your way</span>
          </motion.h1>
          <motion.p
            className="mt-5 max-w-[28ch] text-[16px] leading-relaxed text-[var(--color-fg-muted)] sm:text-[17px]"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.18, ease }}
          >
            Pick where you’re going. See cars headed the same way. Ask for a
            seat in one tap.
          </motion.p>

          <motion.div
            className="mt-10"
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.3, ease }}
          >
            <Button asChild size="lg" className="h-14 w-full text-[15px]">
              <Link href={routes.suggestedRides}>
                Where are you going?
                <ArrowRight className="ml-2 size-4" />
              </Link>
            </Button>
          </motion.div>
        </main>

        <nav className="relative z-20 border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[color-mix(in_srgb,var(--color-bg)_88%,transparent)] px-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl">
          <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
            <Link
              href={routes.riderDashboard}
              className="flex flex-col items-center gap-1 rounded-[14px] py-2 text-[var(--color-brand)]"
            >
              <Home className="size-5" />
              <span className="text-[11px] font-medium">Home</span>
            </Link>
            <Link
              href={routes.suggestedRides}
              className="flex flex-col items-center gap-1 rounded-[14px] bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] py-2 text-[var(--color-brand)]"
            >
              <Search className="size-5" />
              <span className="text-[11px] font-medium">Find</span>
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
              className="flex flex-col items-center gap-1 rounded-[14px] py-2 text-[var(--color-fg-muted)]"
            >
              <UserRound className="size-5" />
              <span className="text-[11px] font-medium">Profile</span>
            </Link>
          </div>
        </nav>
      </div>
    );
  }

  return (
    <div className="relative min-h-svh overflow-x-hidden bg-[var(--color-bg)]">
      <PremiumAtmosphere dense />

      <header className="relative z-20 mx-auto flex w-full max-w-lg items-center justify-between px-5 pt-[max(1.35rem,env(safe-area-inset-top))]">
        <div>
          <p className="font-[family-name:var(--font-display)] text-[1.45rem] font-semibold tracking-[-0.03em] text-[var(--color-fg)]">
            {APP_NAME}
          </p>
          <p className="mt-0.5 text-[13px] text-[var(--color-fg-muted)]">
            {cityName ? `${cityName} · ` : ""}
            {firstName}
          </p>
        </div>
        <Link
          href={routes.rideRequests}
          className="relative flex size-11 items-center justify-center rounded-[14px] bg-[color-mix(in_srgb,var(--color-bg)_70%,transparent)] text-[var(--color-fg)] shadow-[var(--elev-1)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_7%,transparent)] backdrop-blur-md"
          aria-label="Requests"
        >
          <Bell className="size-4" />
          {data.unreadNotifications ? (
            <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-[var(--color-brand)]" />
          ) : null}
        </Link>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-lg flex-col gap-7 px-5 pb-28 pt-8">
        <motion.section
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease }}
          className="relative overflow-hidden rounded-[28px] bg-[color-mix(in_srgb,var(--color-bg)_72%,transparent)] px-5 py-6 shadow-[var(--elev-2)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_7%,transparent)] backdrop-blur-md"
        >
          <div
            className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] blur-2xl"
            aria-hidden
          />
          <p className="relative text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--color-brand)]">
            {todayLabel}
          </p>
          {pickup ? (
            <>
              <h1 className="relative mt-3 font-[family-name:var(--font-display)] text-[1.65rem] font-semibold leading-[1.12] tracking-[-0.035em] text-[var(--color-fg)]">
                Meet at {pickup.address.split(",")[0]}
              </h1>
              <p className="relative mt-2 flex flex-wrap items-center gap-3 text-[13px] text-[var(--color-fg-muted)]">
                {pickup.arrivalTime ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 className="size-3.5" />
                    By {pickup.arrivalTime}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5">
                  <Navigation className="size-3.5" />
                  {pickup.walkMinutes} min walk
                </span>
              </p>
              {ride ? (
                <p className="relative mt-3 text-[14px] text-[var(--color-fg)]">
                  {ride.driver.displayName}
                  {ride.driver.vehicle ? ` · ${ride.driver.vehicle}` : ""}
                </p>
              ) : null}
            </>
          ) : (
            <>
              <h1 className="relative mt-3 font-[family-name:var(--font-display)] text-[1.65rem] font-semibold tracking-[-0.035em] text-[var(--color-fg)]">
                Where next?
              </h1>
              <p className="relative mt-2 text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
                Find a seat for today, or tap a saved route below.
              </p>
              <Button asChild size="lg" className="relative mt-5">
                <Link href={routes.suggestedRides}>
                  Find a seat
                  <ArrowRight className="ml-2 size-4" />
                </Link>
              </Button>
            </>
          )}
        </motion.section>

        {schedules.length ? (
          <section>
            <p className="mb-3 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--color-fg-muted)]">
              <CalendarDays className="size-3.5 text-[var(--color-brand)]" />
              My routes
            </p>
            <div className="flex flex-col gap-2">
              {schedules.map((s) => {
                const runsToday = s.days.includes(todayShort);
                return (
                  <Link
                    key={s.id}
                    href={routes.suggestedRides}
                    className="group rounded-[20px] bg-[color-mix(in_srgb,var(--color-bg)_78%,transparent)] px-4 py-4 shadow-[var(--elev-1)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] transition hover:ring-[color-mix(in_srgb,var(--color-brand)_28%,transparent)]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[12px] font-medium text-[var(--color-brand)]">
                          {s.label}
                          {runsToday ? " · Today" : ""}
                        </p>
                        <p className="mt-1 text-[15px] font-semibold text-[var(--color-fg)]">
                          {s.from} → {s.to}
                        </p>
                        <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
                          {s.leaveAfter} to {s.leaveBefore}
                        </p>
                      </div>
                      <ArrowRight className="size-4 shrink-0 text-[var(--color-fg-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--color-brand)]" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}

        {data.nearbyRoutes.length ? (
          <section>
            <p className="mb-3 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--color-fg-muted)]">
              <Users className="size-3.5 text-[var(--color-brand)]" />
              Near you
            </p>
            <div className="flex flex-col gap-2">
              {data.nearbyRoutes.slice(0, 5).map((r) => (
                <Link
                  key={r.id}
                  href={routes.suggestedRides}
                  className="rounded-[20px] bg-[color-mix(in_srgb,var(--color-bg)_78%,transparent)] px-4 py-4 shadow-[var(--elev-1)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
                >
                  <p className="text-[15px] font-semibold text-[var(--color-fg)]">
                    {r.from.split(",")[0]} → {r.to.split(",")[0]}
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
                    {r.driverName} · {r.seatsAvailable} seats
                  </p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {data.rideHistory.length ? (
          <section>
            <p className="mb-3 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--color-fg-muted)]">
              <MapPinned className="size-3.5 text-[var(--color-brand)]" />
              Recent
            </p>
            <div className="flex flex-col gap-2">
              {data.rideHistory.slice(0, 3).map((h) => (
                <div
                  key={h.requestId}
                  className="rounded-[18px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-4 py-3"
                >
                  <p className="text-[13px] font-medium text-[var(--color-fg)]">
                    {h.driver.displayName}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[var(--color-fg-muted)]">
                    {h.pickup.address.split(",")[0]}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {error ? (
          <p className="text-[13px] text-[var(--color-danger)]" role="alert">
            {error}
          </p>
        ) : null}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[color-mix(in_srgb,var(--color-bg)_88%,transparent)] px-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl">
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
          <Link
            href={routes.riderDashboard}
            className="flex flex-col items-center gap-1 rounded-[14px] py-2 text-[var(--color-brand)]"
          >
            <Home className="size-5" />
            <span className="text-[11px] font-medium">Home</span>
          </Link>
          <Link
            href={routes.suggestedRides}
            className="flex flex-col items-center gap-1 rounded-[14px] py-2 text-[var(--color-fg-muted)]"
          >
            <Search className="size-5" />
            <span className="text-[11px] font-medium">Find</span>
          </Link>
          <Link
            href={routes.rideRequests}
            className="relative flex flex-col items-center gap-1 rounded-[14px] py-2 text-[var(--color-fg-muted)]"
          >
            <Bell className="size-5" />
            <span className="text-[11px] font-medium">Requests</span>
            {data.unreadNotifications ? (
              <span className="absolute right-[22%] top-1.5 size-2 rounded-full bg-[var(--color-brand)]" />
            ) : null}
          </Link>
          <Link
            href={routes.riderProfile}
            className="flex flex-col items-center gap-1 rounded-[14px] py-2 text-[var(--color-fg-muted)]"
          >
            <UserRound className="size-5" />
            <span className="text-[11px] font-medium">Profile</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}

export function RiderDashboardPage() {
  return (
    <RiderGate>
      <DashboardFlow />
    </RiderGate>
  );
}
