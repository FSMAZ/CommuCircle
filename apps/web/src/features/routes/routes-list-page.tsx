"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Plus, Route } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { APP_NAME } from "@/constants/app";
import { routes } from "@/constants/routes";
import { AuthGate } from "@/features/auth/auth-gate";
import { getMe } from "@/features/auth/api";
import {
  archiveDailyRoute,
  listDailyRoutes,
} from "@/features/routes/routes-api";
import type { DailyRoute } from "@/features/routes/types";
import { ApiError } from "@/services/api/client";

function formatMeta(route: DailyRoute) {
  const kind = route.routeKind === "custom" ? "Custom route" : "Fixed schedule";
  const days =
    route.scheduleMode === "weekdays"
      ? "Mon-Fri"
      : route.scheduleMode === "weekends"
        ? "Weekends"
        : route.scheduleDays.join(", ");
  const distance = route.distanceMeters
    ? route.distanceMeters < 1000
      ? `${route.distanceMeters} m`
      : `${(route.distanceMeters / 1000).toFixed(1)} km`
    : null;
  return [kind, days, `${route.seatsAvailable} seats`, distance]
    .filter(Boolean)
    .join(" · ");
}

function DriverRoutesGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    void getMe()
      .then((me) => {
        if (me.hasVehicle !== true || !me.driverSetupCompleted) {
          router.replace(
            me.hasVehicle === false
              ? routes.riderDashboard
              : routes.onboardingReady,
          );
          return;
        }
        setOk(true);
      })
      .catch(() => router.replace(routes.signIn));
  }, [router]);

  if (!ok) {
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

function RoutesListContent() {
  const reduce = useReducedMotion();
  const [items, setItems] = useState<DailyRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    setLoading(true);
    setError(null);
    try {
      const data = await listDailyRoutes();
      setItems(data.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t load routes.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
  }, []);

  async function onArchive(id: string) {
    try {
      await archiveDailyRoute(id);
      setItems((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Couldn’t archive route.",
      );
    }
  }

  return (
    <div className="relative min-h-svh bg-[var(--color-bg)]">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_45%_at_50%_-8%,color-mix(in_srgb,var(--color-brand)_12%,transparent),transparent)]"
        aria-hidden
      />

      <header className="relative z-10 mx-auto flex w-full max-w-lg items-center justify-between px-5 pt-6">
        <p className="font-[family-name:var(--font-display)] text-[15px] font-extrabold tracking-tight text-[var(--cc-color-1)]">
          {APP_NAME}
        </p>
        <Link
          href={routes.dailyRouteNew}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--color-brand)] px-4 text-[13px] font-semibold text-[var(--color-on-brand)]"
        >
          <Plus className="size-4" />
          New route
        </Link>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-lg px-5 pt-8 pb-20">
        <p className="text-[13px] font-medium tracking-[0.14em] text-[var(--color-brand)] uppercase">
          Drives
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-[1.85rem] leading-[1.12] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
          Fixed schedules & custom routes
        </h1>
        <p className="mt-3 max-w-[34ch] text-[15px] leading-relaxed text-[var(--color-fg-muted)]">
          Fixed = regular commute. Custom = school drop / errand path with
          stops. People join near those stops — price you agree in chat.
        </p>

        {loading ? (
          <p className="mt-10 text-[15px] text-[var(--color-fg-muted)]">
            Loading routes…
          </p>
        ) : null}

        {error ? (
          <p
            className="mt-6 text-[13px] text-[var(--color-danger)]"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        {!loading && items.length === 0 ? (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-10 flex flex-col items-start rounded-[24px] bg-[var(--color-bg-elevated)] p-6 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]"
          >
            <div className="flex size-12 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] text-[var(--color-brand)]">
              <Route className="size-5" />
            </div>
            <p className="mt-4 font-[family-name:var(--font-display)] text-[1.15rem] font-extrabold text-[var(--cc-color-1)]">
              Create your first daily route
            </p>
            <p className="mt-2 text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
              Pick home and destination on the map, add pickup stops, set your
              schedule, and save.
            </p>
            <Button asChild size="lg" className="mt-6 w-full">
              <Link href={routes.dailyRouteNew}>Open route planner</Link>
            </Button>
          </motion.div>
        ) : null}

        <div className="mt-8 flex flex-col gap-3">
          {items.map((route, index) => (
            <motion.article
              key={route.id}
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduce ? 0 : index * 0.05 }}
              className="rounded-[22px] border border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[color-mix(in_srgb,var(--color-bg)_90%,var(--color-brand))] p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-[family-name:var(--font-display)] text-[1.05rem] font-extrabold tracking-[-0.02em] text-[var(--cc-color-1)]">
                    {route.name?.trim() || "Morning commute"}
                  </p>
                  <p className="mt-2 text-[14px] font-medium text-[var(--color-fg)]">
                    {route.home.address.split(",")[0]}
                    <span className="mx-2 text-[var(--color-fg-muted)]">→</span>
                    {route.destination.address.split(",")[0]}
                  </p>
                  <p className="mt-2 text-[13px] text-[var(--color-fg-muted)]">
                    {formatMeta(route)}
                    {route.stops.length
                      ? ` · ${route.stops.length} stop${route.stops.length === 1 ? "" : "s"}`
                      : ""}
                  </p>
                </div>
                <Link
                  href={routes.dailyRouteEdit(route.id)}
                  className="flex size-11 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg)]"
                  aria-label="Edit route"
                >
                  <ArrowRight className="size-4" />
                </Link>
              </div>
              <div className="mt-4 flex gap-2">
                <Button asChild size="sm" className="flex-1">
                  <Link href={routes.dailyRouteEdit(route.id)}>Edit</Link>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="flex-1"
                  onClick={() => void onArchive(route.id)}
                >
                  Archive
                </Button>
              </div>
            </motion.article>
          ))}
        </div>
      </main>
    </div>
  );
}

export function RoutesListPage() {
  return (
    <AuthGate expectStep="ready">
      <DriverRoutesGate>
        <RoutesListContent />
      </DriverRoutesGate>
    </AuthGate>
  );
}
