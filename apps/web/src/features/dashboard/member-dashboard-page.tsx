"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Car,
  Clock3,
  Footprints,
  History,
  Home,
  MapPinned,
  PiggyBank,
  MessageCircle,
  Route,
  Search,
  Settings,
  Star,
  Trophy,
  UserRound,
  Users,
  Wallet,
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

import { signInReturningHere } from "@/features/auth/session";
import { isComingSoon } from "@/constants/coming-soon";
import { routes } from "@/constants/routes";
import { getMe, refreshSession } from "@/features/auth/api";
import {
  BecomeDriverWizard,
  CaptainSetupOverlay,
} from "@/features/dashboard/become-driver-wizard";
import {
  fetchCaptainSetup,
  isCaptainRegistrationComplete,
  type CaptainSetupState,
} from "@/features/captain-setup/captain-setup-api";
import { AmountSavedPanel } from "@/features/dashboard/amount-saved-panel";
import {
  EmptyState,
  IconBubble,
  Initials,
  ListRow,
  PanelHeader,
  SectionLabel,
  SoftCard,
  pillPrimary,
  pillSecondary,
} from "@/components/app/app-ui";
import { MemberProfileTab } from "@/features/dashboard/member-profile-tab";
import {
  FEATURE_ENTERED_EVENT,
  hasEnteredFeature,
} from "@/components/app/feature-landing";
import { memberFeatureLandings } from "@/features/dashboard/feature-landings";
import { memberScreenIntros } from "@/features/dashboard/screen-intros";
import { MemberSettingsPanel } from "@/features/dashboard/member-settings-panel";
import { HireDriverPanel } from "@/features/dashboard/hire-driver-panel";
import { WalkingPartnerMapPanel } from "@/features/dashboard/walking-partner-map";
import { WalkingPartnerPanel } from "@/features/dashboard/walking-partner-panel";
import { haversineKm } from "@/lib/commute-pricing";
import { DashboardMapPanel } from "@/features/dashboard/dashboard-map-panel";
import {
  MemberInteractiveMap,
  MemberMyRoutesPanel,
  MemberRouteBuilderOverlay,
  MemberRouteProvider,
  MemberSchedulePanel,
} from "@/features/dashboard/member-route-workspace";
import { MemberChatPanel } from "@/features/dashboard/member-chat-panel";
import { FareOffersPanel } from "@/features/pricing/fare-offers-panel";
import { RouteCaptainsPanel } from "@/features/dashboard/route-captains-panel";
import type { CompanyPrefFilter } from "@/features/dashboard/captain-match-types";
import {
  DashboardShell,
  type DashboardTabDef,
} from "@/features/dashboard/dashboard-shell";
import {
  isExtendedProfileComplete,
  ProfileSetupOverlay,
} from "@/features/dashboard/profile-setup-wizard";
import { fetchOnboardingDraft } from "@/features/onboarding/api";
import type { FixedSchedule } from "@/features/onboarding/types";
import type { SelectedLocation } from "@/features/location/types";
import {
  fetchUnifiedProfile,
  type UnifiedProfile,
} from "@/features/profile/profile-api";
import { fetchRiderDashboard } from "@/features/rider-dashboard/dashboard-api";
import type { RiderDashboard } from "@/features/rider-dashboard/types";
import { ApiError } from "@/services/api/client";

export type MemberTabId =
  | "home"
  | "find"
  | "driver"
  | "schedule"
  | "route"
  | "my-routes"
  | "chat"
  | "history"
  | "savings"
  | "walking"
  | "need-driver"
  | "wallet"
  | "reviews"
  | "leaderboard"
  | "requests"
  | "profile"
  | "settings";

const TABS: DashboardTabDef[] = [
  { id: "home", label: "Home", icon: Home, mobilePrimary: true },
  { id: "find", label: "Find", icon: Search, mobilePrimary: true },
  {
    id: "my-routes",
    label: "My routes",
    icon: Route,
    mobilePrimary: true,
    mobileNavLabel: "Routes",
  },
  {
    id: "chat",
    label: "Connect",
    icon: MessageCircle,
    mobilePrimary: true,
    mobileNavLabel: "Connect",
  },
  { id: "driver", label: "Become a Captain", icon: Car },
  { id: "requests", label: "Requests", icon: Bell },
  { id: "schedule", label: "Schedule", icon: CalendarDays },
  { id: "history", label: "History", icon: History },
  { id: "savings", label: "Amount saved", icon: PiggyBank },
  { id: "walking", label: "Walking partner", icon: Footprints },
  { id: "need-driver", label: "Hire a driver", icon: UserRound },
  { id: "wallet", label: "Wallet", icon: Wallet },
  { id: "reviews", label: "My reviews", icon: Star },
  { id: "leaderboard", label: "Leaderboard", icon: Trophy },
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "settings", label: "Settings", icon: Settings },
];

const HIDDEN_TABS = new Set<MemberTabId>(["wallet", "reviews", "leaderboard"]);

const VISIBLE_TABS = TABS.filter(
  (t) => !HIDDEN_TABS.has(t.id as MemberTabId),
).map((t) => (isComingSoon(t.id) ? { ...t, soon: true } : t));

const MAP_TABS = new Set<MemberTabId>(["home", "find", "route", "schedule"]);
const SPLIT_MAP_TABS = new Set<MemberTabId>(["walking", "need-driver"]);
const CENTERED_TABS = new Set<MemberTabId>([
  "savings",
  "profile",
  "settings",
  "history",
  "my-routes",
  "driver",
  "requests",
]);
const CONNECT_TABS = new Set<MemberTabId>(["chat"]);
const EXTRA_TABS = new Set<MemberTabId>(["route"]);

function parseTab(raw: string | null): MemberTabId {
  if (raw && HIDDEN_TABS.has(raw as MemberTabId)) return "home";
  if (raw && EXTRA_TABS.has(raw as MemberTabId)) return raw as MemberTabId;
  const ok = VISIBLE_TABS.some((t) => t.id === raw);
  return ok ? (raw as MemberTabId) : "home";
}

export function MemberDashboardFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<MemberTabId>(() =>
    parseTab(searchParams.get("tab")),
  );

  const [profile, setProfile] = useState<UnifiedProfile | null>(null);
  const [dash, setDash] = useState<RiderDashboard | null>(null);
  const [schedules, setSchedules] = useState<FixedSchedule[]>([]);
  const [home, setHome] = useState<SelectedLocation | null>(null);
  const [work, setWork] = useState<SelectedLocation | null>(null);
  const [cityName, setCityName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profileSetupOpen, setProfileSetupOpen] = useState(false);
  const [captainSetupOpen, setCaptainSetupOpen] = useState(false);
  const [captainSetup, setCaptainSetup] = useState<CaptainSetupState | null>(
    null,
  );
  const [pendingRouteKind, setPendingRouteKind] = useState<
    "fixed" | "custom" | null
  >(null);
  const [browseRouting, setBrowseRouting] = useState(false);

  const reload = useCallback(async () => {
    const [p, d, draft, captain] = await Promise.all([
      fetchUnifiedProfile().catch(() => null),
      fetchRiderDashboard().catch(() => null),
      fetchOnboardingDraft().catch(() => null),
      fetchCaptainSetup().catch(() => null),
    ]);
    if (p) setProfile(p);
    if (d) setDash(d);
    if (captain) setCaptainSetup(captain);
    setSchedules(draft?.commutePrefs?.fixedSchedules ?? []);
    setCityName(draft?.commutePrefs?.cityName ?? null);
    if (draft?.homeLat != null && draft?.homeLng != null) {
      setHome({
        label: draft.homeArea ?? "Start",
        lat: draft.homeLat,
        lng: draft.homeLng ?? undefined,
      });
    }
    if (draft?.workLat != null && draft?.workLng != null) {
      setWork({
        label: draft.workArea ?? "End",
        lat: draft.workLat,
        lng: draft.workLng ?? undefined,
      });
    }
    setLoading(false);
    return { p, d };
  }, []);

  useEffect(() => {
    void reload().catch((err) =>
      setError(
        err instanceof ApiError ? err.message : "Couldn’t load dashboard.",
      ),
    );
  }, [reload]);

  useEffect(() => {
    const tab = parseTab(searchParams.get("tab"));
    setActiveTab(tab);
  }, [searchParams]);

  const profileComplete = profile ? isExtendedProfileComplete(profile) : false;

  const tabsWithBadges = useMemo(() => {
    const unread = dash?.unreadNotifications ?? 0;
    return VISIBLE_TABS.map((t) =>
      t.id === "requests" && unread > 0 ? { ...t, badge: unread } : t,
    );
  }, [dash?.unreadNotifications]);

  function changeTab(id: string) {
    const tab = id as MemberTabId;
    setActiveTab(tab);
    router.replace(`${routes.riderDashboard}?tab=${tab}`, { scroll: false });
  }

  function openRouteBuilder(kind: "fixed" | "custom" = "fixed") {
    setPendingRouteKind(kind);
    setActiveTab("route");
    router.replace(`${routes.riderDashboard}?tab=route`, { scroll: false });
  }

  function openProfileSetup() {
    setProfileSetupOpen(true);
  }

  function closeProfileSetup() {
    setProfileSetupOpen(false);
  }

  function openCaptainSetup() {
    setCaptainSetupOpen(true);
  }

  function closeCaptainSetup() {
    setCaptainSetupOpen(false);
  }

  const captainRegistered = captainSetup
    ? isCaptainRegistrationComplete(captainSetup) || captainSetup.isCaptain
    : false;

  function onFindClick() {
    if (!profileComplete) {
      openProfileSetup();
      return;
    }
    changeTab("find");
  }

  useEffect(() => {
    if (
      activeTab === "find" &&
      profile &&
      !isExtendedProfileComplete(profile) &&
      // First visit shows the Find landing; the profile prompt follows it.
      hasEnteredFeature("find")
    ) {
      setProfileSetupOpen(true);
    }
  }, [activeTab, profile]);

  useEffect(() => {
    function onEntered(e: Event) {
      const id = (e as CustomEvent<string>).detail;
      if (id === "find" && profile && !isExtendedProfileComplete(profile)) {
        setProfileSetupOpen(true);
      }
    }
    window.addEventListener(FEATURE_ENTERED_EVENT, onEntered);
    return () => window.removeEventListener(FEATURE_ENTERED_EVENT, onEntered);
  }, [profile]);

  if (loading || !dash || !profile) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[var(--color-bg)]">
        <p className="text-[15px] text-[var(--color-fg-muted)]">
          {error ?? "Opening your commute…"}
        </p>
      </div>
    );
  }

  const firstName = profile.displayName.split(" ")[0] || "there";
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "long",
  });
  const todayShort = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][
    new Date().getDay()
  ]!;
  const pickup = dash.nextPickup;
  const ride = dash.todayRide;

  const corridorDistanceKm =
    home?.lat != null &&
    home.lng != null &&
    work?.lat != null &&
    work.lng != null
      ? Math.round(
          haversineKm(
            { lat: home.lat, lng: home.lng },
            { lat: work.lat, lng: work.lng },
          ) *
            1.25 *
            10,
        ) / 10
      : undefined;

  let panel: ReactNode = null;

  switch (activeTab) {
    case "home":
      panel = (
        <HomeTab
          firstName={firstName}
          cityName={cityName}
          todayLabel={todayLabel}
          todayShort={todayShort}
          pickup={pickup}
          ride={ride}
          schedules={schedules}
          dash={dash}
          profileComplete={profileComplete}
          onFindClick={onFindClick}
          onOpenTab={changeTab}
        />
      );
      break;
    case "find":
      panel = profileComplete ? (
        <FindTab
          captainRegistered={captainRegistered}
          captainPending={Boolean(
            captainSetup?.isCaptain && !captainSetup.completed,
          )}
          onBrowseRoutes={() => {
            setBrowseRouting(true);
            changeTab("my-routes");
          }}
          onCaptainRegister={openCaptainSetup}
          onCaptainBuildRoute={() => openRouteBuilder("fixed")}
        />
      ) : (
        <FindSetupPrompt onContinue={openProfileSetup} />
      );
      break;
    case "driver":
      panel = <BecomeDriverWizard onComplete={() => void reload()} />;
      break;
    case "schedule":
      panel = (
        <MemberSchedulePanel onBuildRoute={(kind) => openRouteBuilder(kind)} />
      );
      break;
    case "my-routes":
      panel = (
        <div className="flex w-full flex-col gap-5 pb-4">
          <MemberMyRoutesPanel onBuild={(kind) => openRouteBuilder(kind)} />
          <div className="border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] pt-4">
            <RouteCaptainsPanel
              riderCompanyPref={
                (
                  profile.commutePrefs as {
                    companyAsRider?: CompanyPrefFilter;
                  } | null
                )?.companyAsRider ?? null
              }
              routeFrom={home?.label ?? profile.homeArea}
              routeTo={work?.label ?? profile.workArea}
              homeLat={home?.lat ?? profile.homeLat}
              homeLng={home?.lng ?? profile.homeLng}
              workLat={work?.lat ?? profile.workLat}
              workLng={work?.lng ?? profile.workLng}
              simulateRouting={browseRouting}
              onChangeRoute={() => openRouteBuilder("custom")}
            />
          </div>
        </div>
      );
      break;
    case "chat":
      panel = <MemberChatPanel />;
      break;
    case "route":
      panel = null;
      break;
    case "history":
      panel = <HistoryTab dash={dash} />;
      break;
    case "savings":
      panel = (
        <AmountSavedPanel
          defaultDistanceKm={corridorDistanceKm}
          isCaptain={profile.hasVehicle === true}
        />
      );
      break;
    case "need-driver":
      panel = (
        <HireDriverPanel
          homeArea={home?.label ?? profile.homeArea}
          workArea={work?.label ?? profile.workArea}
          schedules={schedules}
          displayName={profile.displayName}
        />
      );
      break;
    case "walking":
      panel = (
        <WalkingPartnerPanel
          homeArea={home?.label ?? profile.homeArea}
          workArea={work?.label ?? profile.workArea}
          home={
            home?.lat != null && home.lng != null
              ? { lat: home.lat, lng: home.lng, label: home.label }
              : profile.homeLat != null && profile.homeLng != null
                ? {
                    lat: profile.homeLat,
                    lng: profile.homeLng,
                    label: profile.homeArea ?? "Home",
                  }
                : null
          }
          work={
            work?.lat != null && work.lng != null
              ? { lat: work.lat, lng: work.lng, label: work.label }
              : profile.workLat != null && profile.workLng != null
                ? {
                    lat: profile.workLat,
                    lng: profile.workLng,
                    label: profile.workArea ?? "Work",
                  }
                : null
          }
          schedules={schedules}
          displayName={profile.displayName}
        />
      );
      break;
    case "requests":
      panel = <RequestsTab dash={dash} />;
      break;
    case "profile":
      panel = (
        <MemberProfileTab profile={profile} onSaved={() => void reload()} />
      );
      break;
    case "settings":
      panel = <MemberSettingsPanel profile={profile} />;
      break;
    default:
      panel = null;
  }

  const useInteractiveMap = activeTab === "route" || activeTab === "schedule";
  const hideContent = activeTab === "route";

  return (
    <>
      <ProfileSetupOverlay
        open={profileSetupOpen && !profileComplete}
        initialProfile={profile}
        onComplete={(p) => {
          setProfile(p);
          if (isExtendedProfileComplete(p)) {
            closeProfileSetup();
            changeTab("find");
          }
        }}
        onDismiss={() => {
          closeProfileSetup();
          if (activeTab === "find") changeTab("home");
        }}
      />
      <CaptainSetupOverlay
        open={captainSetupOpen}
        onComplete={() => {
          closeCaptainSetup();
          void reload();
          openRouteBuilder("fixed");
        }}
        onDismiss={closeCaptainSetup}
      />
      <MemberRouteProvider
        onLocationsSaved={({ home: h, work: w }) => {
          if (h) {
            setHome({
              label: h.address,
              lat: h.lat,
              lng: h.lng,
            });
          }
          if (w) {
            setWork({
              label: w.address,
              lat: w.lat,
              lng: w.lng,
            });
          }
        }}
      >
        <DashboardShell
          userLabel={firstName}
          roleLabel="Circler"
          tabs={tabsWithBadges}
          activeTab={activeTab}
          onTabChange={changeTab}
          showMap={
            !CONNECT_TABS.has(activeTab) &&
            (MAP_TABS.has(activeTab) || SPLIT_MAP_TABS.has(activeTab))
          }
          contentLayout={
            CONNECT_TABS.has(activeTab)
              ? "connect"
              : CENTERED_TABS.has(activeTab)
                ? "centered"
                : SPLIT_MAP_TABS.has(activeTab)
                  ? "split"
                  : "rail"
          }
          hideContent={hideContent}
          intros={memberScreenIntros}
          landings={memberFeatureLandings}
          mapOverlay={
            hideContent ? (
              <MemberRouteBuilderOverlay
                initialKind={pendingRouteKind ?? "fixed"}
                onBack={() => {
                  setPendingRouteKind(null);
                  setActiveTab("my-routes");
                  router.replace(`${routes.riderDashboard}?tab=my-routes`, {
                    scroll: false,
                  });
                }}
                onDone={() => {
                  setPendingRouteKind(null);
                  setActiveTab("my-routes");
                  router.replace(`${routes.riderDashboard}?tab=my-routes`, {
                    scroll: false,
                  });
                }}
              />
            ) : null
          }
          mapPanel={
            activeTab === "need-driver" ? (
              <DashboardMapPanel home={home} work={work} className="h-full" />
            ) : activeTab === "walking" ? (
              <WalkingPartnerMapPanel
                home={
                  home?.lat != null && home.lng != null
                    ? { lat: home.lat, lng: home.lng, label: home.label }
                    : null
                }
                work={
                  work?.lat != null && work.lng != null
                    ? { lat: work.lat, lng: work.lng, label: work.label }
                    : null
                }
                className="h-full"
              />
            ) : useInteractiveMap ? (
              <MemberInteractiveMap
                className="h-full"
                elevatePickBar={hideContent}
              />
            ) : (
              <DashboardMapPanel home={home} work={work} className="h-full" />
            )
          }
        >
          {error ? (
            <p
              className="mb-4 text-[13px] text-[var(--color-danger)]"
              role="alert"
            >
              {error}
            </p>
          ) : null}
          {panel}
        </DashboardShell>
      </MemberRouteProvider>
    </>
  );
}

const easeOut = [0.22, 1, 0.36, 1] as const;

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

const quickActions = [
  {
    id: "find",
    label: "Find a ride",
    note: "Seats on your road",
    icon: Search,
  },
  {
    id: "driver",
    label: "Share a ride",
    note: "Offer your seats",
    icon: Car,
  },
  {
    id: "walking",
    label: "Walking partner",
    note: "Walk with someone",
    icon: Footprints,
  },
] as const;

function HomeTab({
  firstName,
  cityName,
  todayLabel,
  todayShort,
  pickup,
  ride,
  schedules,
  dash,
  profileComplete,
  onFindClick,
  onOpenTab,
}: {
  firstName: string;
  cityName: string | null;
  todayLabel: string;
  todayShort: string;
  pickup: RiderDashboard["nextPickup"];
  ride: RiderDashboard["todayRide"];
  schedules: FixedSchedule[];
  dash: RiderDashboard;
  profileComplete: boolean;
  onFindClick: () => void;
  onOpenTab: (id: string) => void;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="flex flex-col gap-5 pb-2">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: easeOut }}
      >
        <p className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_20%,transparent)] px-3 py-1 text-[12px] font-semibold text-[var(--cc-color-1)]">
          <CalendarDays className="size-3.5" />
          {todayLabel}
          {cityName ? ` · ${cityName}` : ""}
        </p>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-[1.75rem] leading-[1.1] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
          {greeting()}, {firstName}!
        </h1>
        <p className="mt-1 text-[14.5px] text-[var(--color-fg-secondary)]">
          Let&apos;s find your next ride.
        </p>
      </motion.div>

      {!profileComplete ? (
        <div className="relative overflow-hidden rounded-[22px] bg-[linear-gradient(135deg,var(--cc-color-3),var(--cc-color-1))] p-4 text-white">
          <div
            className="absolute -top-10 -right-8 size-32 rounded-full bg-white/10"
            aria-hidden
          />
          <p className="relative text-[15px] font-semibold">
            One step left before you can find seats
          </p>
          <p className="relative mt-1 text-[13px] text-white/80">
            Company, designation, photo and CNIC. About 2 minutes.
          </p>
          <button
            type="button"
            onClick={onFindClick}
            className="relative mt-3 inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13.5px] font-semibold text-[var(--cc-color-1)] transition-transform hover:translate-x-0.5"
          >
            Finish my profile
            <ArrowRight className="size-3.5" />
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-3 gap-2">
        {quickActions.map((q, i) => (
          <motion.button
            key={q.id}
            type="button"
            onClick={() => (q.id === "find" ? onFindClick() : onOpenTab(q.id))}
            className="group flex flex-col items-center gap-2 rounded-[20px] bg-[var(--color-bg-elevated)] px-2 py-3.5 text-center ring-1 ring-[var(--color-border)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-22px_rgba(2,40,24,0.55)]"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.45,
              delay: 0.1 + i * 0.07,
              ease: easeOut,
            }}
          >
            <span className="grid size-11 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--cc-color-3)_12%,transparent)] text-[var(--cc-color-3)] transition-transform group-hover:scale-110 group-hover:rotate-[-4deg]">
              <q.icon className="size-5" />
            </span>
            <span>
              <span className="block text-[13px] leading-tight font-semibold text-[var(--cc-color-1)]">
                {q.label}
              </span>
              <span className="mt-0.5 block text-[11px] leading-tight text-[var(--color-fg-muted)]">
                {isComingSoon(q.id) ? "Coming soon" : q.note}
              </span>
            </span>
          </motion.button>
        ))}
      </div>

      <section className="relative overflow-hidden rounded-[24px] bg-[var(--cc-color-1)] p-5 text-white">
        <svg
          aria-hidden
          viewBox="0 0 300 120"
          className="absolute right-0 bottom-0 h-28 w-full opacity-25"
          fill="none"
        >
          <path
            d="M0 100 C 70 40, 140 120, 210 60 S 290 30, 310 50"
            stroke="var(--cc-color-2)"
            strokeWidth="2"
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
        </svg>
        {pickup ? (
          <div className="relative">
            <p className="text-[12px] font-semibold tracking-[0.14em] text-[var(--cc-color-2)] uppercase">
              Today&apos;s pickup
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-[1.3rem] leading-tight font-bold">
              {pickup.address.split(",")[0]}
            </h2>
            {pickup.arrivalTime ? (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[13px]">
                <Clock3 className="size-3.5" />
                Be there by {pickup.arrivalTime}
              </p>
            ) : null}
            {ride ? (
              <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/[0.08] p-3">
                <Initials
                  name={ride.driver.displayName}
                  tone="light"
                  size="sm"
                />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-semibold">
                    {ride.driver.displayName}
                  </span>
                  {ride.driver.vehicle ? (
                    <span className="block truncate text-[12.5px] text-white/70">
                      {ride.driver.vehicle}
                    </span>
                  ) : null}
                </span>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="relative">
            <p className="text-[12px] font-semibold tracking-[0.14em] text-[var(--cc-color-2)] uppercase">
              Nothing booked yet
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-[1.3rem] leading-tight font-bold">
              Where are you headed next?
            </h2>
            <p className="mt-1.5 text-[13.5px] text-white/75">
              See Captains already driving your road, and ask for a seat.
            </p>
            <button
              type="button"
              onClick={onFindClick}
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--cc-color-2)] text-[14.5px] font-semibold text-[var(--cc-color-1)] transition-colors hover:bg-white"
            >
              Find a seat
              <ArrowRight className="size-4" />
            </button>
          </div>
        )}
      </section>

      {schedules.length ? (
        <section>
          <SectionLabel
            icon={Route}
            action={
              <button
                type="button"
                onClick={() => onOpenTab("my-routes")}
                className="text-[12.5px] font-semibold text-[var(--cc-color-3)] hover:underline"
              >
                View all
              </button>
            }
          >
            My routes
          </SectionLabel>
          <div className="flex flex-col gap-2">
            {schedules.map((s, i) => {
              const today = s.days.includes(todayShort);
              return (
                <ListRow
                  key={s.id}
                  index={i}
                  onClick={() => onOpenTab("my-routes")}
                  leading={
                    <IconBubble
                      icon={today ? Clock3 : Route}
                      tone={today ? "dark" : "light"}
                    />
                  }
                  title={`${s.from} → ${s.to}`}
                  subtitle={`${s.label}${today ? " · Today" : ""} · ${s.leaveAfter}–${s.leaveBefore}`}
                />
              );
            })}
          </div>
        </section>
      ) : null}

      {dash.matchedRoutes.length ? (
        <section>
          <SectionLabel icon={Users}>Captains on your road</SectionLabel>
          <div className="flex flex-col gap-2">
            {dash.matchedRoutes.slice(0, 4).map((r, i) => (
              <ListRow
                key={r.id}
                index={i}
                href={routes.suggestedRides}
                leading={<Initials name={r.driverName} />}
                title={r.driverName}
                subtitle={`${r.from.split(",")[0]} → ${r.to.split(",")[0]}`}
                trailing={
                  <span className="shrink-0 rounded-full bg-[color-mix(in_srgb,var(--cc-color-3)_12%,transparent)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--cc-color-1)]">
                    {r.seatsAvailable}{" "}
                    {r.seatsAvailable === 1 ? "seat" : "seats"}
                  </span>
                }
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function FindSetupPrompt({ onContinue }: { onContinue: () => void }) {
  return (
    <EmptyState
      icon={UserRound}
      title="Finish your profile first"
      body="Company, designation, photo and CNIC. The same quick steps as onboarding, so Captains know who's asking."
      action={
        <button type="button" className={pillPrimary} onClick={onContinue}>
          Continue setup
          <ArrowRight className="size-4" />
        </button>
      }
    />
  );
}

function FindTab({
  captainRegistered,
  captainPending,
  onBrowseRoutes,
  onCaptainRegister,
  onCaptainBuildRoute,
}: {
  captainRegistered: boolean;
  captainPending: boolean;
  onBrowseRoutes: () => void;
  onCaptainRegister: () => void;
  onCaptainBuildRoute: () => void;
}) {
  return (
    <div className="flex flex-col gap-5 pb-2">
      <PanelHeader
        eyebrow="Find"
        title="Find a ride"
        description="See who already drives your road, or offer your own seats."
      />

      <section className="relative overflow-hidden rounded-[24px] bg-[var(--cc-color-1)] p-5 text-white">
        <div
          className="absolute -top-12 -right-10 size-40 rounded-full bg-[radial-gradient(circle,rgba(112,185,75,0.4),transparent_65%)]"
          aria-hidden
        />
        <span className="relative grid size-11 place-items-center rounded-2xl bg-white/10 text-[var(--cc-color-2)]">
          <Search className="size-5" />
        </span>
        <h3 className="relative mt-3 font-[family-name:var(--font-display)] text-[1.2rem] font-bold">
          Need a seat?
        </h3>
        <p className="relative mt-1 text-[13.5px] text-white/75">
          Matched Captains on your route. Send a request, chat, and agree the
          details.
        </p>
        <button
          type="button"
          onClick={onBrowseRoutes}
          className="relative mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--cc-color-2)] text-[14.5px] font-semibold text-[var(--cc-color-1)] transition-colors hover:bg-white"
        >
          Captains on my route
          <ArrowRight className="size-4" />
        </button>
      </section>

      <div className="flex flex-col gap-2">
        <ListRow
          href={routes.suggestedRides}
          leading={<IconBubble icon={MapPinned} />}
          title="Full discovery map"
          subtitle="Browse every route near you"
        />
        <ListRow
          index={1}
          href={routes.rideRequests}
          leading={<IconBubble icon={Bell} />}
          title="My seat requests"
          subtitle="Pending, accepted and past"
        />
      </div>

      <SoftCard className="p-5">
        <div className="flex items-start gap-3">
          <IconBubble icon={Car} tone="dark" />
          <div className="min-w-0">
            <p className="text-[11.5px] font-semibold tracking-[0.14em] text-[var(--cc-color-3)] uppercase">
              Offer seats
            </p>
            <h3 className="mt-0.5 font-[family-name:var(--font-display)] text-[1.1rem] font-bold text-[var(--cc-color-1)]">
              {captainRegistered ? "You're a Captain" : "Register as a Captain"}
            </h3>
          </div>
        </div>
        {captainRegistered ? (
          <>
            <p className="mt-3 rounded-[14px] bg-[color-mix(in_srgb,var(--cc-color-3)_8%,transparent)] px-3.5 py-2.5 text-[13px] text-[var(--color-fg-secondary)]">
              {captainPending
                ? "Registration submitted. Our team is reviewing it. You can still build your route."
                : "Vehicle registered. Define your route to see distance and charges."}
            </p>
            <button
              type="button"
              className={`${pillPrimary} mt-4 w-full`}
              onClick={onCaptainBuildRoute}
            >
              Define my route
              <ArrowRight className="size-4" />
            </button>
          </>
        ) : (
          <>
            <p className="mt-3 text-[13.5px] leading-relaxed text-[var(--color-fg-secondary)]">
              4 steps: CNIC, licence, vehicle photos, fuel average and your
              per-km rate. Route charges show once your route is set.
            </p>
            <button
              type="button"
              className={`${pillSecondary} mt-4 w-full`}
              onClick={onCaptainRegister}
            >
              Start Captain registration
              <ArrowRight className="size-4" />
            </button>
          </>
        )}
      </SoftCard>
    </div>
  );
}

function HistoryTab({ dash }: { dash: RiderDashboard }) {
  const items = dash.rideHistory;
  return (
    <div className="flex flex-col gap-5">
      <PanelHeader
        eyebrow="History"
        title="Your past rides"
        description="Everyone you've travelled with, most recent first."
      />
      {items.length ? (
        <div className="flex flex-col gap-2">
          {items.map((h, i) => (
            <ListRow
              key={h.requestId}
              index={i}
              leading={<Initials name={h.driver.displayName} />}
              title={h.driver.displayName}
              subtitle={`Picked up at ${h.pickup.address.split(",")[0]}`}
              trailing={<span />}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={History}
          title="No rides yet"
          body="Once you finish your first shared ride, it'll be listed here."
        />
      )}
    </div>
  );
}

const statusTone: Record<string, string> = {
  accepted:
    "bg-[color-mix(in_srgb,var(--cc-color-3)_14%,transparent)] text-[var(--cc-color-1)]",
  confirmed:
    "bg-[color-mix(in_srgb,var(--cc-color-3)_14%,transparent)] text-[var(--cc-color-1)]",
  pending: "bg-[#fdf1dc] text-[#8a5a00]",
  declined: "bg-[#fbe4e4] text-[#8f2a2a]",
  cancelled: "bg-[var(--color-bg-muted)] text-[var(--color-fg-muted)]",
};

function RequestsTab({ dash }: { dash: RiderDashboard }) {
  const open = dash.openRequests;
  return (
    <div className="flex flex-col gap-5">
      <PanelHeader
        eyebrow="Requests"
        title="Seat requests"
        description="Requests you've sent, and offers from Captains."
        action={
          <Link
            href={routes.rideRequests}
            className="shrink-0 text-[13px] font-semibold text-[var(--cc-color-3)] hover:underline"
          >
            Open all
          </Link>
        }
      />
      <FareOffersPanel />
      {open.length ? (
        <div className="flex flex-col gap-2">
          {open.map((req, i) => (
            <ListRow
              key={req.requestId}
              index={i}
              href={routes.rideRequests}
              leading={<Initials name={req.driver.displayName} />}
              title={req.driver.displayName}
              subtitle={req.driver.vehicle ?? "Captain"}
              trailing={
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-semibold capitalize ${statusTone[req.status] ?? statusTone.cancelled}`}
                >
                  {req.status}
                </span>
              }
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Bell}
          title="No open requests"
          body="Find a seat on your road and send your first request. It'll show up here."
        />
      )}
    </div>
  );
}

function MemberGate({ children }: { children: ReactNode }) {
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
        // Not signed in: send them to sign in, then straight back to this tab.
        router.replace(signInReturningHere());
      }
    })();
  }, [router]);

  if (!ok) return null;
  return <>{children}</>;
}

export function MemberDashboardPage() {
  return (
    <MemberGate>
      <MemberDashboardFlow />
    </MemberGate>
  );
}
