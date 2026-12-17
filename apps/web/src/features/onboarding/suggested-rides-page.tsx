"use client";

import { Button } from "@commucircle/ui";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { APP_NAME } from "@/constants/app";
import { routes } from "@/constants/routes";
import { AuthGate } from "@/features/auth/auth-gate";
import { getMe, logoutAccount } from "@/features/auth/api";
import {
  fetchSuggestedRides,
  type SuggestedRide,
  type SuggestedRidesResponse,
} from "@/features/onboarding/rider-setup-api";
import { ApiError } from "@/services/api/client";

function RideCard({ ride, index }: { ride: SuggestedRide; index: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.article
      layout
      initial={reduce ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: reduce ? 0 : 0.08 * index,
        duration: 0.45,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="relative overflow-hidden rounded-[24px] border border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[color-mix(in_srgb,var(--color-bg)_88%,var(--color-brand))] p-5 shadow-[0_18px_40px_-28px_color-mix(in_srgb,var(--color-fg)_35%,transparent)]"
    >
      <div
        className="pointer-events-none absolute -top-10 -right-8 size-32 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--color-brand)_18%,transparent),transparent_70%)]"
        aria-hidden
      />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="font-[family-name:var(--font-display)] text-[1.05rem] font-extrabold tracking-[-0.02em] text-[var(--cc-color-1)]">
            {ride.driverName}
          </p>
          <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
            {ride.vehicle || ride.vehicleType}
          </p>
        </div>
        <motion.span
          initial={reduce ? false : { scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: reduce ? 0 : 0.12 + index * 0.05 }}
          className="rounded-full bg-[var(--color-brand)] px-3 py-1 text-[12px] font-semibold text-[var(--color-on-brand)]"
        >
          {ride.matchScore}%
        </motion.span>
      </div>

      <p className="relative mt-4 text-[15px] font-medium tracking-[-0.01em] text-[var(--color-fg)]">
        {ride.from}
        <span className="mx-2 text-[var(--color-fg-muted)]">→</span>
        {ride.to}
      </p>
      <p className="relative mt-1 text-[13px] text-[var(--color-fg-muted)]">
        Leaves {ride.window} · {ride.seats} open seat
        {ride.seats === 1 ? "" : "s"}
      </p>
      <p className="relative mt-3 text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
        {ride.why}
      </p>

      {ride.tags.length ? (
        <div className="relative mt-4 flex flex-wrap gap-1.5">
          {ride.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-fg-muted)]"
            >
              {tag}
            </span>
          ))}
        </div>
      ) : null}

      {ride.preview ? (
        <p className="relative mt-4 text-[12px] text-[var(--color-fg-muted)]">
          Preview match while your circle fills in.
        </p>
      ) : null}
    </motion.article>
  );
}

function SuggestedRidesContent() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [data, setData] = useState<SuggestedRidesResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const me = await getMe();
        if (me.hasVehicle !== false) {
          router.replace(routes.onboardingReady);
          return;
        }
        setData(await fetchSuggestedRides());
      } catch (err) {
        if (err instanceof ApiError && err.code === "NOT_A_RIDER") {
          router.replace(routes.onboardingReady);
          return;
        }
        setError("Couldn’t load suggestions right now.");
      }
    })();
  }, [router]);

  async function onLogout() {
    setBusy(true);
    try {
      await logoutAccount();
    } catch {
      // still navigate
    }
    router.replace(routes.signIn);
  }

  return (
    <div className="relative min-h-svh overflow-x-hidden bg-[var(--color-bg)]">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,color-mix(in_srgb,var(--color-brand)_14%,transparent),transparent)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-[40%] h-64 bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--color-brand)_6%,transparent),transparent_70%)]"
        aria-hidden
      />

      <header className="relative z-10 mx-auto flex w-full max-w-lg items-center justify-between px-6 pt-6">
        <p className="font-[family-name:var(--font-display)] text-[15px] font-extrabold tracking-tight text-[var(--cc-color-1)]">
          {APP_NAME}
        </p>
        <button
          type="button"
          onClick={() => void onLogout()}
          disabled={busy}
          className="text-[13px] text-[var(--color-fg-muted)] transition hover:text-[var(--color-fg)]"
        >
          {busy ? "Signing out…" : "Sign out"}
        </button>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-lg px-6 pt-10 pb-16">
        <AnimatePresence mode="wait">
          {!data && !error ? (
            <motion.p
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-[15px] text-[var(--color-fg-muted)]"
            >
              Tuning rides to your mornings…
            </motion.p>
          ) : null}

          {error ? (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <p className="text-[15px] text-[var(--color-danger)]">{error}</p>
              <Button asChild size="lg" className="mt-6 w-full">
                <Link href={routes.home}>Explore CommuCircle</Link>
              </Button>
            </motion.div>
          ) : null}

          {data ? (
            <motion.div
              key="content"
              initial={reduce ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="text-[13px] font-medium tracking-[0.14em] text-[var(--color-brand)] uppercase">
                For your commute
              </p>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-[1.85rem] leading-[1.12] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
                {data.headline}
              </h1>
              <p className="mt-3 max-w-[34ch] text-[15px] leading-relaxed text-[var(--color-fg-muted)]">
                {data.subtitle}
              </p>
              <p className="mt-4 text-[13px] text-[var(--color-fg-muted)]">
                {data.route.from} → {data.route.to} · {data.route.after} to{" "}
                {data.route.before}
              </p>

              <div className="mt-8 flex flex-col gap-4">
                {data.items.map((ride, index) => (
                  <RideCard key={ride.id} ride={ride} index={index} />
                ))}
              </div>

              <div className="mt-10 flex flex-col gap-3">
                <Button asChild size="lg" className="w-full">
                  <Link href={routes.home}>Explore CommuCircle</Link>
                </Button>
                <p className="text-center text-[12px] leading-relaxed text-[var(--color-fg-muted)]">
                  Requests open carefully as your circle grows. These matches
                  stay tuned to you.
                </p>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </main>
    </div>
  );
}

export function SuggestedRidesPage() {
  return (
    <AuthGate expectStep="ready">
      <SuggestedRidesContent />
    </AuthGate>
  );
}
