"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Check,
  Home,
  MapPinned,
  MessageCircle,
  Pause,
  Phone,
  Play,
  Plus,
  Square,
  Star,
  Trash2,
  UserRound,
  Users,
  Inbox,
  CircleHelp,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { PremiumAtmosphere } from "@/components/app/premium-atmosphere";
import { ScreenIntro, useScreenIntro } from "@/components/app/screen-intro";
import { BrandLogo } from "@/components/brand-logo";
import { APP_NAME } from "@/constants/app";
import { signInReturningHere } from "@/features/auth/session";
import { routes } from "@/constants/routes";
import { estimateSeatFarePkr } from "@/lib/commute-pricing";
import { AuthGate } from "@/features/auth/auth-gate";
import { isCaptainAccount } from "@/features/auth/captain-access";
import { getMe } from "@/features/auth/api";
import {
  acceptRideRequest,
  createRiderReview,
  declineRideRequest,
  fetchDriverDashboard,
  finishTrip,
  markDriverNotificationRead,
  pauseTrip,
  resumeTrip,
  startTrip,
} from "@/features/driver-dashboard/dashboard-api";
import { ChatPanel } from "@/features/discovery/chat-panel";
import { archiveDailyRoute } from "@/features/routes/routes-api";
import { DashboardLeafletMap } from "@/features/routes/map/route-map-canvas";
import "@/features/routes/map/route-map.css";
import { captainScreenIntros } from "@/features/driver-dashboard/screen-intros";
import type {
  DashboardRequest,
  DriverDashboard,
  DriverTab,
} from "@/features/driver-dashboard/types";
import { MemberProfilePanel } from "@/features/profile/member-profile-panel";
import {
  ProfileDetailCard,
  type PersonCard,
} from "@/features/profile/profile-detail-card";
import type { MeResponse } from "@/types/api";
import { ApiError } from "@/services/api/client";

/** Map an accepted/pending rider into the shared full profile card. */
function riderToPersonCard(r: DashboardRequest["rider"]): PersonCard {
  return {
    accountId: r.accountId,
    displayName: r.displayName,
    avatarUrl: r.avatarUrl,
    role: "circler",
    persona: r.persona,
    ratingAvg: r.ratingAvg,
    reviewCount: r.reviewCount,
    nicOnFile: r.nicOnFile,
    phoneVerified: r.phoneVerified,
    contactPhone: r.contactPhone,
    homeArea: r.homeArea,
    workArea: r.workArea,
    memberSince: r.memberSince,
  };
}

const ease = [0.22, 1, 0.36, 1] as const;
const GUIDE_KEY = "cc_driver_guide_seen";

function formatWhen(iso: string) {
  try {
    return new Date(iso).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function Stars({
  value,
  size = "sm",
}: {
  value: number | null | undefined;
  size?: "sm" | "md";
}) {
  const v = value ?? 0;
  const cls = size === "md" ? "size-4" : "size-3.5";
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${v} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={[
            cls,
            n <= Math.round(v)
              ? "fill-[var(--color-brand)] text-[var(--color-brand)]"
              : "text-[color-mix(in_srgb,var(--color-fg)_22%,transparent)]",
          ].join(" ")}
        />
      ))}
    </span>
  );
}

function RatingLine({ avg, count }: { avg?: number | null; count?: number }) {
  if (!count) {
    return (
      <p className="text-[12px] text-[var(--color-fg-muted)]">
        New on CommuCircle
      </p>
    );
  }
  return (
    <p className="flex items-center gap-1.5 text-[12px] text-[var(--color-fg-muted)]">
      <Stars value={avg} />
      <span>
        {avg?.toFixed(1)} · {count} review{count === 1 ? "" : "s"}
      </span>
    </p>
  );
}

function DriverGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    void getMe()
      .then((me) => {
        if (!isCaptainAccount(me)) {
          router.replace(
            me.hasVehicle === false
              ? routes.riderDashboard
              : routes.onboardingReady,
          );
          return;
        }
        if (!me.setupCompleted) {
          router.replace(routes.onboardingSetup);
          return;
        }
        setOk(true);
      })
      .catch(() => router.replace(signInReturningHere()));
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

function ReviewAlerts({
  data,
  onDismiss,
}: {
  data: DriverDashboard;
  onDismiss: (id: string) => void;
}) {
  const unreadReview = (data.notifications ?? []).find(
    (n) => n.kind === "review" && !n.readAt,
  );
  const approved = data.driver.approved;
  const rejected = data.driver.reviewStatus === "rejected";

  if (unreadReview) {
    const isApprove =
      approved || unreadReview.title.toLowerCase().includes("approv");
    return (
      <div
        className={[
          "rounded-[22px] px-5 py-4 ring-1",
          isApprove
            ? "bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] ring-[color-mix(in_srgb,var(--color-brand)_22%,transparent)]"
            : "bg-[color-mix(in_srgb,var(--color-danger)_10%,transparent)] ring-[color-mix(in_srgb,var(--color-danger)_18%,transparent)]",
        ].join(" ")}
      >
        <p
          className={[
            "text-[12px] font-semibold tracking-[0.14em] uppercase",
            isApprove
              ? "text-[var(--color-brand)]"
              : "text-[var(--color-danger)]",
          ].join(" ")}
        >
          {isApprove ? "Admin approved" : "Admin update"}
        </p>
        <p className="mt-2 font-[family-name:var(--font-display)] text-[1.25rem] font-extrabold tracking-[-0.02em] text-[var(--cc-color-1)]">
          {unreadReview.title}
        </p>
        <p className="mt-2 text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
          {unreadReview.body}
        </p>
        <button
          type="button"
          onClick={() => onDismiss(unreadReview.id)}
          className="mt-3 text-[13px] font-medium text-[var(--color-brand)]"
        >
          Got it
        </button>
      </div>
    );
  }

  if (!approved && !rejected) return null;

  if (approved) {
    return (
      <div className="rounded-[22px] bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] px-5 py-4 ring-1 ring-[color-mix(in_srgb,var(--color-brand)_18%,transparent)]">
        <p className="text-[12px] font-semibold tracking-[0.14em] text-[var(--color-brand)] uppercase">
          Live · Admin approved
        </p>
        <p className="mt-1 text-[14px] text-[var(--color-fg-muted)]">
          Your car profile is approved. Riders on your corridor can request a
          seat.
        </p>
      </div>
    );
  }

  return null;
}

function CallActions({
  phone,
  name,
}: {
  phone: string | null | undefined;
  name: string;
}) {
  if (!phone) {
    return (
      <p className="mt-2 text-[12px] text-[var(--color-fg-muted)]">
        Number unlocks after accept, when {name.split(" ")[0]} verified their
        phone.
      </p>
    );
  }
  const wa = phone.replace(/^\+/, "").replace(/\D/g, "");
  return (
    <div className="mt-3 flex gap-2">
      <Button asChild size="sm" className="flex-1">
        <a href={`tel:${phone}`}>
          <Phone className="mr-1.5 size-3.5" />
          Call
        </a>
      </Button>
      <Button asChild size="sm" variant="secondary" className="flex-1">
        <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">
          <MessageCircle className="mr-1.5 size-3.5" />
          WhatsApp
        </a>
      </Button>
    </div>
  );
}

function HowItWorks({ compact = false }: { compact?: boolean }) {
  const steps = [
    {
      t: "Save your daily drive",
      d: "Set home → office or campus on the map. Choose seats and days once.",
    },
    {
      t: "Requests arrive",
      d: "When someone asks for a seat, it shows in Requests with name, rating, and walk distance.",
    },
    {
      t: "Accept → call",
      d: "After you accept, their number appears under Seats. Confirm meetup by Call or WhatsApp.",
    },
    {
      t: "Rate after the ride",
      d: "Leave 1 to 5 stars from the Seats tab. Reviews build trust in your circle.",
    },
  ];

  return (
    <section
      className={[
        "rounded-[24px] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_7%,transparent)]",
        compact
          ? "bg-[color-mix(in_srgb,var(--color-brand)_8%,transparent)] px-4 py-4"
          : "bg-[color-mix(in_srgb,var(--color-bg)_78%,transparent)] px-5 py-5 shadow-[var(--elev-1)]",
      ].join(" ")}
    >
      <p className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.14em] text-[var(--color-brand)] uppercase">
        <BookOpen className="size-3.5" />
        How to use · Sharing seats
      </p>
      <ol className={compact ? "mt-3 space-y-2.5" : "mt-4 space-y-4"}>
        {steps.map((s, i) => (
          <li key={s.t} className="flex gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-brand)] text-[12px] font-semibold text-[var(--color-on-brand)]">
              {i + 1}
            </span>
            <div>
              <p className="text-[14px] font-semibold text-[var(--color-fg)]">
                {s.t}
              </p>
              {!compact ? (
                <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
                  {s.d}
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ReviewComposer({
  requestId,
  riderName,
  busy,
  onSubmit,
}: {
  requestId: string;
  riderName: string;
  busy: boolean;
  onSubmit: (rating: number, body: string) => Promise<void>;
}) {
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button
        type="button"
        size="sm"
        variant="secondary"
        className="mt-3 w-full"
        onClick={() => setOpen(true)}
      >
        <Star className="mr-1.5 size-3.5" />
        Rate {riderName.split(" ")[0]}
      </Button>
    );
  }

  return (
    <div className="mt-3 rounded-[16px] bg-[var(--color-bg-elevated)] p-3 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
      <p className="text-[12px] font-medium text-[var(--color-fg-muted)]">
        How was the ride with {riderName.split(" ")[0]}?
      </p>
      <div className="mt-2 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            className="p-1"
            aria-label={`${n} stars`}
          >
            <Star
              className={[
                "size-6",
                n <= rating
                  ? "fill-[var(--color-brand)] text-[var(--color-brand)]"
                  : "text-[color-mix(in_srgb,var(--color-fg)_25%,transparent)]",
              ].join(" ")}
            />
          </button>
        ))}
      </div>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={2}
        maxLength={500}
        placeholder="Optional note (punctual, respectful…)"
        className="mt-2 w-full resize-none rounded-[12px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[var(--color-bg)] px-3 py-2 text-[13px] outline-none focus:border-[var(--color-brand)]"
      />
      <div className="mt-2 flex gap-2">
        <Button
          type="button"
          size="sm"
          className="flex-1"
          disabled={busy}
          onClick={() => void onSubmit(rating, body)}
        >
          Submit review
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => setOpen(false)}
        >
          Cancel
        </Button>
      </div>
      <p className="mt-1 text-[10px] text-[var(--color-fg-muted)]">
        Request {requestId.slice(0, 8)}…
      </p>
    </div>
  );
}

function DashboardFlow() {
  const reduce = useReducedMotion();
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialTab = useMemo(() => {
    const t = searchParams.get("tab");
    if (t === "requests" || t === "riders" || t === "profile" || t === "home") {
      return t;
    }
    return "home" as DriverTab;
  }, [searchParams]);

  const [tab, setTab] = useState<DriverTab>(initialTab);
  const intro = useScreenIntro(`captain-${tab}`);
  const [data, setData] = useState<DriverDashboard | null>(null);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(true);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    try {
      setShowGuide(window.localStorage.getItem(GUIDE_KEY) !== "1");
    } catch {
      setShowGuide(true);
    }
  }, []);

  const reload = useCallback(async () => {
    const profile = await getMe().catch(() => null);
    if (profile) setMe(profile);

    // Incomplete car profile should still open the dashboard shell (CTA to /setup).
    if (profile && profile.hasVehicle && !profile.detailsSetupCompleted) {
      const now = new Date();
      setData({
        driver: {
          displayName: profile.displayName,
          avatarUrl: profile.avatarUrl ?? null,
          reviewStatus: profile.reviewStatus,
          reviewNote: profile.reviewNote,
          approved: Boolean(profile.driverApproved),
        },
        serviceDate: now.toISOString().slice(0, 10),
        dayLabel: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][
          now.getDay()
        ]!,
        routeStatus: "no_route",
        todayRoute: null,
        todayStops: [],
        trip: null,
        pendingRequests: [],
        acceptedRiders: [],
        recurringRoutes: [],
        tripHistory: [],
        reviews: [],
        notifications: [],
        seatsAvailable: 0,
        seatsTaken: 0,
      });
      return null;
    }

    const next = await fetchDriverDashboard();
    setData(next);
    return next;
  }, []);

  useEffect(() => {
    void reload().catch((err) =>
      setError(
        err instanceof ApiError ? err.message : "Couldn’t load dashboard.",
      ),
    );
  }, [reload]);

  useEffect(() => {
    const id = window.setInterval(() => {
      void fetchDriverDashboard()
        .then(setData)
        .catch(() => undefined);
    }, 20000);
    return () => window.clearInterval(id);
  }, []);

  function goTab(next: DriverTab) {
    setTab(next);
    const url =
      next === "home"
        ? routes.driverDashboard
        : `${routes.driverDashboard}?tab=${next}`;
    router.replace(url, { scroll: false });
  }

  function dismissGuide() {
    setShowGuide(false);
    try {
      window.localStorage.setItem(GUIDE_KEY, "1");
    } catch {
      // ignore
    }
  }

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    const needsSetup =
      Boolean(error?.toLowerCase().includes("car profile")) ||
      me?.detailsSetupCompleted === false;
    return (
      <div className="relative flex min-h-svh flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-6">
        <PremiumAtmosphere dense />
        <p className="relative z-10 text-center text-[15px] text-[var(--color-fg-muted)]">
          {error ?? "Opening your drive…"}
        </p>
        {needsSetup || error ? (
          <Button
            asChild
            size="lg"
            className="relative z-10 h-12 w-full max-w-sm"
          >
            <Link href={routes.detailsSetup}>
              Continue car profile
              <ArrowRight className="ml-2 size-4" />
            </Link>
          </Button>
        ) : null}
      </div>
    );
  }

  const route = data.todayRoute;
  const trip = data.trip;
  const firstName = data.driver.displayName.split(" ")[0] || "there";
  const hasAnyRoute = Boolean(route || data.recurringRoutes.length);
  const pendingCount = data.pendingRequests.length;
  const ridersCount = data.acceptedRiders.length;
  const routeTitle =
    route?.name?.trim() ||
    (route
      ? `${route.home.address.split(",")[0]} → ${route.destination.address.split(",")[0]}`
      : null);

  return (
    <div className="relative flex min-h-svh bg-[var(--color-bg)] lg:h-svh lg:overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_80%_0%,color-mix(in_srgb,var(--cc-color-2)_14%,transparent),transparent)]"
      />

      <ScreenIntro
        content={captainScreenIntros[tab]}
        visible={intro.visible}
        onClose={intro.close}
      />

      <aside className="relative z-20 hidden w-[232px] shrink-0 flex-col overflow-hidden bg-[var(--cc-color-1)] text-white lg:flex xl:w-[248px]">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -left-20 size-72 rounded-full bg-[radial-gradient(circle,rgba(112,185,75,0.28),transparent_65%)]"
        />
        <div className="relative px-4 pt-5 pb-4">
          <Link
            href={routes.home}
            aria-label={`${APP_NAME} home`}
            className="inline-flex rounded-2xl bg-white px-3 py-2 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.5)]"
          >
            <BrandLogo size={30} link={false} />
          </Link>
        </div>
        <nav
          aria-label="Captain dashboard"
          className="relative flex flex-1 flex-col gap-0.5 px-3 pb-3"
        >
          {(
            [
              ["home", "Home", Home, 0],
              ["requests", "Requests", Inbox, pendingCount],
              ["riders", "Seats", Users, ridersCount],
              ["profile", "Profile", UserRound, 0],
            ] as const
          ).map(([id, label, Icon, badge]) => {
            const on = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => goTab(id)}
                aria-current={on ? "page" : undefined}
                className={[
                  "group relative flex items-center gap-3 rounded-[14px] px-3 py-2.5 text-left text-[13.5px] transition-colors",
                  on
                    ? "font-semibold text-[var(--cc-color-1)]"
                    : "font-medium text-white/72 hover:bg-white/[0.07] hover:text-white",
                ].join(" ")}
              >
                {on ? (
                  <motion.span
                    layoutId="captain-nav-active"
                    className="absolute inset-0 rounded-[14px] bg-white shadow-[0_8px_24px_-12px_rgba(0,0,0,0.45)]"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                ) : null}
                <Icon
                  className={[
                    "relative size-[18px] shrink-0 transition-transform group-hover:scale-110",
                    on ? "text-[var(--cc-color-3)]" : "",
                  ].join(" ")}
                />
                <span className="relative flex-1">{label}</span>
                {badge > 0 ? (
                  <span className="relative min-w-5 rounded-full bg-[var(--cc-color-2)] px-1.5 text-center text-[10.5px] leading-5 font-bold text-[var(--cc-color-1)]">
                    {badge > 9 ? "9+" : badge}
                  </span>
                ) : null}
              </button>
            );
          })}
          <Link
            href={routes.dailyRouteNew}
            className="mt-3 flex items-center gap-3 rounded-[14px] bg-[var(--cc-color-2)] px-3 py-2.5 text-[13.5px] font-semibold text-[var(--cc-color-1)] transition-colors hover:bg-white"
          >
            <MapPinned className="size-[18px]" />
            Edit route
          </Link>
        </nav>
        <div className="relative border-t border-white/10 p-3">
          <div className="flex items-center gap-3 rounded-2xl bg-white/[0.07] p-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--cc-color-2)] font-[family-name:var(--font-display)] text-[15px] font-bold text-[var(--cc-color-1)]">
              {(firstName[0] ?? "C").toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold">
                {firstName}
              </span>
              <span className="block truncate text-[12px] text-white/60">
                Captain
                {data.driver.reviewCount
                  ? ` · ★ ${data.driver.ratingAvg?.toFixed(1)}`
                  : ""}
              </span>
            </span>
            <button
              type="button"
              onClick={intro.open}
              aria-label="What's on this screen?"
              title="What's on this screen?"
              className="grid size-8 shrink-0 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <CircleHelp className="size-[18px]" />
            </button>
          </div>
        </div>
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="relative z-20 flex w-full items-center justify-between gap-3 border-b border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-bg)_92%,transparent)] px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur lg:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo size={30} link={false} />
            <div className="mt-0.5 flex min-w-0 items-center gap-2">
              <p className="truncate text-[13px] font-medium text-[var(--color-fg-muted)]">
                Captain · {firstName}
              </p>
              {data.driver.reviewCount ? (
                <span className="flex items-center gap-1 text-[12px] text-[var(--color-brand)]">
                  <Star className="size-3 fill-current" />
                  {data.driver.ratingAvg?.toFixed(1)}
                </span>
              ) : null}
            </div>
          </div>
          {pendingCount > 0 && tab !== "requests" ? (
            <button
              type="button"
              onClick={() => goTab("requests")}
              className="rounded-full bg-[var(--color-brand)] px-3 py-1.5 text-[12px] font-semibold text-[var(--color-on-brand)]"
            >
              {pendingCount} new
            </button>
          ) : (
            <button
              type="button"
              onClick={intro.open}
              className="grid size-10 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--cc-color-3)_10%,transparent)] text-[var(--cc-color-3)]"
              aria-label="What's on this screen?"
            >
              <CircleHelp className="size-5" />
            </button>
          )}
        </header>

        {tab === "home" && route ? (
          <div className="relative z-10 flex min-h-0 flex-1 flex-col lg:flex-row">
            <div className="relative h-[38vh] min-h-[38vh] shrink-0 lg:h-auto lg:min-h-0 lg:flex-1">
              <DashboardLeafletMap route={route} />
            </div>
            <main className="w-full overflow-y-auto border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[color-mix(in_srgb,var(--color-bg)_94%,transparent)] px-5 py-5 pb-28 lg:w-[420px] lg:shrink-0 lg:border-t-0 lg:border-l lg:pb-6 lg:shadow-[-8px_0_24px_-20px_color-mix(in_srgb,var(--color-fg)_30%,transparent)]">
              <HomePanel
                data={data}
                route={route}
                trip={trip}
                routeTitle={routeTitle}
                hasAnyRoute={hasAnyRoute}
                detailsSetupCompleted={Boolean(me?.detailsSetupCompleted)}
                busy={busy}
                reduce={Boolean(reduce)}
                hideMap
                onStart={() => route && void run(() => startTrip(route.id))}
                onPause={() => trip && void run(() => pauseTrip(trip.id))}
                onResume={() => trip && void run(() => resumeTrip(trip.id))}
                onFinish={() => trip && void run(() => finishTrip(trip.id))}
                onOpenRequests={() => goTab("requests")}
                onDeleteRoute={(id) => void run(() => archiveDailyRoute(id))}
              />
            </main>
          </div>
        ) : (
          <main className="relative z-10 mx-auto w-full max-w-lg px-5 pt-5 pb-28 lg:max-w-2xl lg:pt-6 lg:pb-6">
            {tab === "home" && !route ? (
              <div className="flex flex-col gap-5">
                <ReviewAlerts
                  data={data}
                  onDismiss={(id) =>
                    void markDriverNotificationRead(id).then(() => reload())
                  }
                />
                {showGuide || !hasAnyRoute ? (
                  <div className="flex flex-col gap-2">
                    <HowItWorks compact={hasAnyRoute} />
                    {hasAnyRoute && showGuide ? (
                      <button
                        type="button"
                        onClick={dismissGuide}
                        className="self-end text-[12px] font-medium text-[var(--color-fg-muted)]"
                      >
                        Got it · hide
                      </button>
                    ) : null}
                  </div>
                ) : null}

                <HomePanel
                  data={data}
                  route={route}
                  trip={trip}
                  routeTitle={routeTitle}
                  hasAnyRoute={hasAnyRoute}
                  detailsSetupCompleted={Boolean(me?.detailsSetupCompleted)}
                  busy={busy}
                  reduce={Boolean(reduce)}
                  hideMap
                  onStart={() =>
                    data.todayRoute &&
                    void run(() => startTrip(data.todayRoute!.id))
                  }
                  onPause={() => trip && void run(() => pauseTrip(trip.id))}
                  onResume={() => trip && void run(() => resumeTrip(trip.id))}
                  onFinish={() => trip && void run(() => finishTrip(trip.id))}
                  onOpenRequests={() => goTab("requests")}
                  onDeleteRoute={(id) => void run(() => archiveDailyRoute(id))}
                />
              </div>
            ) : null}

            {tab === "requests" ? (
              <RequestsPanel
                pending={data.pendingRequests}
                busy={busy}
                reduce={Boolean(reduce)}
                onAccept={(id) => void run(() => acceptRideRequest(id))}
                onDecline={(id) => void run(() => declineRideRequest(id))}
              />
            ) : null}

            {tab === "riders" ? (
              <RidersPanel
                riders={data.acceptedRiders}
                busy={busy}
                onReview={async (rideRequestId, rating, body) => {
                  await run(() =>
                    createRiderReview({
                      rideRequestId,
                      rating,
                      body: body || undefined,
                    }),
                  );
                }}
              />
            ) : null}

            {tab === "profile" ? (
              <ProfilePanel
                data={data}
                onShowGuide={() => {
                  setShowGuide(true);
                  try {
                    window.localStorage.removeItem(GUIDE_KEY);
                  } catch {
                    // ignore
                  }
                  goTab("home");
                }}
                onSaved={() => void reload()}
              />
            ) : null}

            {error ? (
              <p
                className="mt-4 text-[13px] text-[var(--color-danger)]"
                role="alert"
              >
                {error}
              </p>
            ) : null}
          </main>
        )}

        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-bg-elevated)_96%,transparent)] px-2 pt-1 pb-[max(0.45rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-20px_rgba(2,40,24,0.35)] backdrop-blur-xl lg:hidden">
          <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
            {(
              [
                ["home", "Home", Home, 0],
                ["requests", "Requests", Inbox, pendingCount],
                ["riders", "Seats", Users, ridersCount],
                ["profile", "Profile", UserRound, 0],
              ] as const
            ).map(([id, label, Icon, badge]) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => goTab(id)}
                  className={[
                    "relative flex flex-col items-center gap-0.5 rounded-[14px] px-1 py-2 text-[11px] font-medium transition",
                    active
                      ? "font-semibold text-[var(--cc-color-1)]"
                      : "text-[var(--color-fg-muted)]",
                  ].join(" ")}
                >
                  <span
                    className={[
                      "relative grid h-7 w-12 place-items-center rounded-full transition-colors",
                      active
                        ? "bg-[color-mix(in_srgb,var(--cc-color-2)_30%,transparent)] text-[var(--cc-color-3)]"
                        : "",
                    ].join(" ")}
                  >
                    <Icon
                      className={[
                        "size-5",
                        active ? "stroke-[2.25]" : "stroke-[1.75]",
                      ].join(" ")}
                    />
                    {badge > 0 ? (
                      <span className="absolute -top-1 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--cc-color-3)] px-1 text-[9px] font-bold text-white">
                        {badge > 9 ? "9+" : badge}
                      </span>
                    ) : null}
                  </span>
                  {label}
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}

function HomePanel({
  data,
  route,
  trip,
  routeTitle,
  hasAnyRoute,
  detailsSetupCompleted,
  busy,
  reduce,
  hideMap = false,
  onStart,
  onPause,
  onResume,
  onFinish,
  onOpenRequests,
  onDeleteRoute,
}: {
  data: DriverDashboard;
  route: DriverDashboard["todayRoute"];
  trip: DriverDashboard["trip"];
  routeTitle: string | null;
  hasAnyRoute: boolean;
  detailsSetupCompleted: boolean;
  busy: boolean;
  reduce: boolean;
  hideMap?: boolean;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onFinish: () => void;
  onOpenRequests: () => void;
  onDeleteRoute: (id: string) => void;
}) {
  // detailsSetup / admin review never fully block home after 3-step onboarding.

  if (!hasAnyRoute) {
    return (
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }}
      >
        <h1 className="font-[family-name:var(--font-display)] text-[2rem] leading-[1.1] font-extrabold tracking-[-0.04em] text-[var(--cc-color-1)]">
          First step: save your daily drive
        </h1>
        <p className="mt-3 max-w-[32ch] text-[15px] leading-relaxed text-[var(--color-fg-muted)]">
          Then people can ask for a seat. Accept → call → ride → review.
        </p>
        <Button asChild size="lg" className="mt-8 h-14 w-full">
          <Link href={routes.dailyRouteNew}>
            Save my daily drive
            <ArrowRight className="ml-2 size-4" />
          </Link>
        </Button>
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <motion.section
        initial={reduce ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }}
        className="relative overflow-hidden rounded-[28px] bg-[color-mix(in_srgb,var(--color-bg)_72%,transparent)] px-5 py-6 shadow-[var(--elev-2)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_7%,transparent)] backdrop-blur-md"
      >
        {route ? (
          <>
            <p className="text-[12px] font-semibold tracking-[0.16em] text-[var(--color-brand)] uppercase">
              Today’s drive
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-display)] text-[1.5rem] leading-[1.12] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
              {routeTitle}
            </h1>
            <p className="mt-2 text-[14px] text-[var(--color-fg-muted)]">
              {data.seatsTaken}/{route.seatsAvailable} seats ·{" "}
              {data.pendingRequests.length} waiting
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {!trip ? (
                <Button
                  type="button"
                  size="lg"
                  disabled={busy}
                  onClick={onStart}
                >
                  <Play className="mr-2 size-4" />
                  I’m leaving now
                </Button>
              ) : null}
              {trip?.status === "active" ? (
                <>
                  <Button
                    type="button"
                    size="lg"
                    variant="secondary"
                    disabled={busy}
                    onClick={onPause}
                  >
                    <Pause className="mr-2 size-4" />
                    Pause
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    disabled={busy}
                    onClick={onFinish}
                  >
                    <Square className="mr-2 size-4" />
                    Done
                  </Button>
                </>
              ) : null}
              {trip?.status === "paused" ? (
                <>
                  <Button
                    type="button"
                    size="lg"
                    disabled={busy}
                    onClick={onResume}
                  >
                    <Play className="mr-2 size-4" />
                    Continue
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    variant="secondary"
                    disabled={busy}
                    onClick={onFinish}
                  >
                    Done
                  </Button>
                </>
              ) : null}
            </div>
          </>
        ) : (
          <>
            <p className="text-[12px] font-semibold tracking-[0.16em] text-[var(--color-brand)] uppercase">
              Today
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-display)] text-[1.5rem] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
              No drive for {data.dayLabel}
            </h1>
            <p className="mt-2 text-[14px] text-[var(--color-fg-muted)]">
              None of your saved routes run today. Edit the days, or check
              Requests.
            </p>
          </>
        )}
      </motion.section>

      {data.pendingRequests.length ? (
        <button
          type="button"
          onClick={onOpenRequests}
          className="flex w-full items-center justify-between rounded-[22px] bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] px-4 py-4 text-left"
        >
          <div>
            <p className="text-[15px] font-semibold text-[var(--color-fg)]">
              {data.pendingRequests.length} seat request
              {data.pendingRequests.length === 1 ? "" : "s"}
            </p>
            <p className="mt-0.5 text-[13px] text-[var(--color-fg-muted)]">
              Accept or pass with rating and details
            </p>
          </div>
          <ArrowRight className="size-4 text-[var(--color-brand)]" />
        </button>
      ) : null}

      {route && !hideMap ? (
        <section className="overflow-hidden rounded-[24px] shadow-[var(--elev-2)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_8%,transparent)]">
          <div className="relative h-56 min-h-[220px] md:h-72 md:min-h-[280px]">
            <DashboardLeafletMap route={route} />
          </div>
        </section>
      ) : null}

      {route ? (
        <section>
          <p className="mb-3 flex items-center gap-2 text-[13px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
            <MapPinned className="size-3.5 text-[var(--color-brand)]" />
            Path
          </p>
          <ol className="flex flex-col border-l border-[color-mix(in_srgb,var(--color-brand)_30%,transparent)] pl-4">
            <li className="relative pb-3 text-[14px] text-[var(--color-fg)]">
              <span className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-[var(--color-brand)]" />
              {route.home.address.split(",")[0]}
            </li>
            {data.todayStops.map((s) => (
              <li
                key={s.id}
                className="relative pb-3 text-[14px] text-[var(--color-fg-muted)]"
              >
                <span className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-[color-mix(in_srgb,var(--color-brand)_50%,transparent)]" />
                {s.address.split(",")[0]}
              </li>
            ))}
            <li className="relative text-[14px] text-[var(--color-fg)]">
              <span className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-[#C45C26]" />
              {route.destination.address.split(",")[0]}
            </li>
          </ol>
        </section>
      ) : null}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[13px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
            Saved drives
          </p>
          <Link
            href={routes.dailyRouteNew}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--color-brand)]"
          >
            <Plus className="size-3.5" />
            Add
          </Link>
        </div>
        <div className="flex flex-col gap-2">
          {data.recurringRoutes.map((r) => (
            <div
              key={r.id}
              className="rounded-[20px] bg-[color-mix(in_srgb,var(--color-bg)_78%,transparent)] px-4 py-4 shadow-[var(--elev-1)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
            >
              <div className="flex items-start justify-between gap-2">
                <Link
                  href={routes.dailyRouteEdit(r.id)}
                  className="min-w-0 flex-1 text-[15px] font-semibold text-[var(--color-fg)] transition hover:text-[var(--color-brand)]"
                >
                  {r.name?.trim() ||
                    `${r.home.address.split(",")[0]} → ${r.destination.address.split(",")[0]}`}
                </Link>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[var(--color-fg-muted)] uppercase">
                    {r.routeKind === "custom" ? "Custom" : "Fixed"}
                  </span>
                  <button
                    type="button"
                    aria-label="Delete route"
                    disabled={busy}
                    onClick={() => {
                      if (
                        window.confirm(
                          "Delete this route? It will no longer be visible to riders.",
                        )
                      ) {
                        onDeleteRoute(r.id);
                      }
                    }}
                    className="flex size-7 items-center justify-center rounded-full text-[var(--color-fg-muted)] transition hover:bg-[color-mix(in_srgb,var(--color-danger)_14%,transparent)] hover:text-[var(--color-danger)] disabled:opacity-50"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
              <Link
                href={routes.dailyRouteEdit(r.id)}
                className="mt-1 block text-[12px] text-[var(--color-fg-muted)]"
              >
                {r.scheduleDays.join(" · ")}
                {r.runsToday ? " · Today" : ""}
                {r.stops?.length ? ` · ${r.stops.length} stops` : ""}
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function RequestsPanel({
  pending,
  busy,
  reduce,
  onAccept,
  onDecline,
}: {
  pending: DashboardRequest[];
  busy: boolean;
  reduce: boolean;
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
}) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-[1.75rem] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
          Seat requests
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
          Each request shows name, rating, walk distance, and note. After you
          accept, their number unlocks on the Seats tab.
        </p>
      </div>

      {!pending.length ? (
        <div className="rounded-[24px] bg-[color-mix(in_srgb,var(--color-bg)_75%,transparent)] px-5 py-8 text-center shadow-[var(--elev-1)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]">
          <Inbox className="mx-auto size-8 text-[var(--color-brand)] opacity-70" />
          <p className="mt-3 text-[15px] font-semibold text-[var(--color-fg)]">
            No requests right now
          </p>
          <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
            When someone asks for a seat, it shows up here with a notification.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {pending.map((req, i) => (
            <motion.article
              key={req.id}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduce ? 0 : i * 0.04, ease }}
              className="rounded-[24px] bg-[color-mix(in_srgb,var(--color-bg)_78%,transparent)] p-4 shadow-[var(--elev-1)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_7%,transparent)]"
            >
              <ProfileDetailCard person={riderToPersonCard(req.rider)} />
              <div className="mt-3">
                <div className="min-w-0 flex-1">
                  <p className="mt-2 text-[13px] text-[var(--color-fg)]">
                    Pickup · {req.stop.address.split(",")[0]}
                    {req.stop.arrivalTime ? ` · ${req.stop.arrivalTime}` : ""}
                  </p>
                  <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
                    Going to {req.riderDestination.address.split(",")[0]} ·{" "}
                    {req.walkMinutes} min walk · agree price in chat
                  </p>
                  {req.note ? (
                    <p className="mt-2 rounded-[12px] bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] px-3 py-2 text-[13px] text-[var(--color-fg)]">
                      “{req.note}”
                    </p>
                  ) : null}
                  <p className="mt-2 text-[11px] text-[var(--color-fg-muted)]">
                    {formatWhen(req.createdAt)}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <Button
                  type="button"
                  size="lg"
                  className="flex-1"
                  disabled={busy}
                  onClick={() => onAccept(req.id)}
                >
                  <Check className="mr-1.5 size-4" />
                  Accept
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="secondary"
                  className="flex-1"
                  disabled={busy}
                  onClick={() => onDecline(req.id)}
                >
                  <X className="mr-1.5 size-4" />
                  Pass
                </Button>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </div>
  );
}

function RidersPanel({
  riders,
  busy,
  onReview,
}: {
  riders: DashboardRequest[];
  busy: boolean;
  onReview: (id: string, rating: number, body: string) => Promise<void>;
}) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-[1.75rem] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
          Riding with you
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
          People on your seats: call, meet up, then rate. Reviews build trust.
        </p>
      </div>

      {!riders.length ? (
        <div className="rounded-[24px] bg-[color-mix(in_srgb,var(--color-bg)_75%,transparent)] px-5 py-8 text-center shadow-[var(--elev-1)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]">
          <Users className="mx-auto size-8 text-[var(--color-brand)] opacity-70" />
          <p className="mt-3 text-[15px] font-semibold text-[var(--color-fg)]">
            No seats filled yet
          </p>
          <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
            Accept a request and details plus call options appear here.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {riders.map((req) => (
            <article
              key={req.id}
              className="rounded-[24px] bg-[color-mix(in_srgb,var(--color-brand)_8%,transparent)] p-4 ring-1 ring-[color-mix(in_srgb,var(--color-brand)_12%,transparent)]"
            >
              <ProfileDetailCard person={riderToPersonCard(req.rider)} />
              <div className="mt-3">
                <div className="min-w-0 flex-1">
                  <p className="mt-2 text-[13px] text-[var(--color-fg)]">
                    Meet · {req.stop.address.split(",")[0]}
                    {req.stop.arrivalTime ? ` · ${req.stop.arrivalTime}` : ""}
                  </p>
                  <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
                    To {req.riderDestination.address.split(",")[0]}
                  </p>
                  {req.rider.contactPhone ? (
                    <p className="mt-2 font-mono text-[13px] text-[var(--color-fg)]">
                      {req.rider.contactPhone}
                    </p>
                  ) : null}
                  <CallActions
                    phone={req.rider.contactPhone}
                    name={req.rider.displayName}
                  />
                  <ChatPanel
                    rideRequestId={req.id}
                    enabled
                    suggestedPricePkr={
                      req.stop.lat && req.riderDestination.lat
                        ? estimateSeatFarePkr({
                            pickup: { lat: req.stop.lat, lng: req.stop.lng },
                            dropoff: {
                              lat: req.riderDestination.lat,
                              lng: req.riderDestination.lng,
                            },
                          }).farePkr
                        : null
                    }
                  />
                  {req.alreadyReviewed ? (
                    <p className="mt-3 text-[12px] font-medium text-[var(--color-brand)]">
                      Review submitted ✓
                    </p>
                  ) : (
                    <ReviewComposer
                      requestId={req.id}
                      riderName={req.rider.displayName}
                      busy={busy}
                      onSubmit={(rating, body) =>
                        onReview(req.id, rating, body)
                      }
                    />
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function ProfilePanel({
  data,
  onShowGuide,
  onSaved,
}: {
  data: DriverDashboard;
  onShowGuide: () => void;
  onSaved: () => void;
}) {
  return (
    <MemberProfilePanel
      role="captain"
      onSaved={onSaved}
      extras={
        <div className="flex flex-col gap-6">
          <section className="rounded-[20px] bg-[var(--color-bg-elevated)] px-4 py-4 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[14px] font-semibold text-[var(--color-fg)]">
                  Your reputation
                </p>
                <RatingLine
                  avg={data.driver.ratingAvg}
                  count={data.driver.reviewCount}
                />
              </div>
              <button
                type="button"
                onClick={onShowGuide}
                className="text-[12px] font-medium text-[var(--color-brand)]"
              >
                Show guide →
              </button>
            </div>
            <div className="mt-3">
              <HowItWorks />
            </div>
          </section>

          {(data.scheduleSuggestions?.length ?? 0) > 0 ? (
            <section>
              <p className="mb-2 text-[13px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
                Fixed schedule suggestions
              </p>
              <div className="flex flex-col gap-2">
                {data.scheduleSuggestions!.map((s) => (
                  <Link
                    key={s.id}
                    href={routes.dailyRouteNew}
                    className="rounded-[20px] bg-[color-mix(in_srgb,var(--color-bg)_78%,transparent)] px-4 py-3.5 shadow-[var(--elev-1)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
                  >
                    <p className="text-[14px] font-semibold text-[var(--color-fg)]">
                      {s.label}
                    </p>
                    <p className="mt-1 text-[13px] text-[var(--color-fg)]">
                      {s.from.split(",")[0]}
                      <span className="mx-1.5 text-[var(--color-fg-muted)]">
                        →
                      </span>
                      {s.to.split(",")[0]}
                    </p>
                    <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
                      {s.days.join(" · ")}
                      {s.leaveAfter ? ` · leave ~${s.leaveAfter}` : ""}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <section>
            <p className="mb-3 text-[13px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
              Reviews about you
            </p>
            {!data.reviews?.length ? (
              <div className="rounded-[20px] bg-[var(--color-bg-elevated)] px-4 py-5 text-[14px] text-[var(--color-fg-muted)] shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
                No reviews yet. After shared rides, people can rate you here.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {data.reviews.map((r) => (
                  <article
                    key={r.id}
                    className="rounded-[20px] bg-[color-mix(in_srgb,var(--color-bg)_78%,transparent)] px-4 py-3.5 shadow-[var(--elev-1)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[14px] font-semibold text-[var(--color-fg)]">
                          {r.author.displayName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--color-fg-muted)]">
                          {formatWhen(r.createdAt)}
                        </p>
                      </div>
                      <Stars value={r.rating} size="md" />
                    </div>
                    {r.body ? (
                      <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-fg)]">
                        {r.body}
                      </p>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      }
    />
  );
}

export function DriverDashboardPage() {
  return (
    <AuthGate expectStep="ready">
      <DriverGate>
        <DashboardFlow />
      </DriverGate>
    </AuthGate>
  );
}
