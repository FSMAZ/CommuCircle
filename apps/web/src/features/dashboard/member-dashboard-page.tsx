"use client";

import { Button } from "@commucircle/ui";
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
import { ComingSoonPanel } from "@/features/dashboard/coming-soon-panel";
import { MemberProfileTab } from "@/features/dashboard/member-profile-tab";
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

const HIDDEN_TABS = new Set<MemberTabId>([
  "wallet",
  "reviews",
  "leaderboard",
]);

const VISIBLE_TABS = TABS.filter((t) => !HIDDEN_TABS.has(t.id as MemberTabId));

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
      setError(err instanceof ApiError ? err.message : "Couldn’t load dashboard."),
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
      t.id === "requests" && unread > 0
        ? { ...t, badge: unread }
        : t,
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
    if (activeTab === "find" && profile && !isExtendedProfileComplete(profile)) {
      setProfileSetupOpen(true);
    }
  }, [activeTab, profile]);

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
  const todayLabel = new Date().toLocaleDateString(undefined, { weekday: "long" });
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
      panel = (
        <BecomeDriverWizard
          onComplete={() => void reload()}
        />
      );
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
                (profile.commutePrefs as { companyAsRider?: CompanyPrefFilter } | null)
                  ?.companyAsRider ?? null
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
        <MemberProfileTab
          profile={profile}
          onSaved={() => void reload()}
        />
      );
      break;
    case "settings":
      panel = <MemberSettingsPanel profile={profile} />;
      break;
    default:
      panel = null;
  }

  const useInteractiveMap =
    activeTab === "route" || activeTab === "schedule";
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
          mapOverlay={
            hideContent ? (
              <MemberRouteBuilderOverlay
                initialKind={pendingRouteKind ?? "fixed"}
                onBack={() => {
                  setPendingRouteKind(null);
                  setActiveTab("my-routes");
                  router.replace(
                    `${routes.riderDashboard}?tab=my-routes`,
                    { scroll: false },
                  );
                }}
                onDone={() => {
                  setPendingRouteKind(null);
                  setActiveTab("my-routes");
                  router.replace(
                    `${routes.riderDashboard}?tab=my-routes`,
                    { scroll: false },
                  );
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
            <p className="mb-4 text-[13px] text-[var(--color-danger)]" role="alert">
              {error}
            </p>
          ) : null}
          {panel}
        </DashboardShell>
      </MemberRouteProvider>
    </>
  );
}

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
}) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--color-brand)]">
          {todayLabel}
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-[1.65rem] font-semibold tracking-[-0.03em]">
          Hi {firstName}
          {cityName ? (
            <span className="block text-[1rem] font-normal text-[var(--color-fg-muted)]">
              {cityName}
            </span>
          ) : null}
        </h1>
      </div>

      {!profileComplete ? (
        <div className="rounded-[18px] bg-[color-mix(in_srgb,var(--color-brand)_10%,transparent)] px-4 py-4">
          <p className="text-[14px] font-medium text-[var(--color-fg)]">
            Complete your work profile to find seats
          </p>
          <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
            Company, designation, photo, and CNIC — about 2 minutes.
          </p>
          <Button type="button" size="sm" className="mt-3" onClick={onFindClick}>
            Continue setup
            <ArrowRight className="ml-1.5 size-3.5" />
          </Button>
        </div>
      ) : null}

      <section className="rounded-[22px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-4 py-5">
        {pickup ? (
          <>
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--color-brand)]">
              Today&apos;s pickup
            </p>
            <h2 className="mt-2 text-[1.2rem] font-semibold">
              {pickup.address.split(",")[0]}
            </h2>
            <p className="mt-2 flex flex-wrap gap-3 text-[13px] text-[var(--color-fg-muted)]">
              {pickup.arrivalTime ? (
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="size-3.5" />
                  By {pickup.arrivalTime}
                </span>
              ) : null}
            </p>
            {ride ? (
              <p className="mt-2 text-[14px]">
                {ride.driver.displayName}
                {ride.driver.vehicle ? ` · ${ride.driver.vehicle}` : ""}
              </p>
            ) : null}
          </>
        ) : (
          <>
            <h2 className="text-[1.15rem] font-semibold">Where next?</h2>
            <p className="mt-1 text-[14px] text-[var(--color-fg-muted)]">
              Find a seat on your corridor or browse matched Captains.
            </p>
            <Button type="button" className="mt-4 w-full" onClick={onFindClick}>
              Find a seat
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </>
        )}
      </section>

      {schedules.length ? (
        <section>
          <p className="mb-3 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--color-fg-muted)]">
            <CalendarDays className="size-3.5 text-[var(--color-brand)]" />
            My routes
          </p>
          <div className="flex flex-col gap-2">
            {schedules.map((s) => (
              <div
                key={s.id}
                className="rounded-[16px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-4 py-3"
              >
                <p className="text-[12px] font-medium text-[var(--color-brand)]">
                  {s.label}
                  {s.days.includes(todayShort) ? " · Today" : ""}
                </p>
                <p className="mt-1 text-[15px] font-semibold">
                  {s.from} → {s.to}
                </p>
                <p className="mt-0.5 text-[12px] text-[var(--color-fg-muted)]">
                  {s.leaveAfter} – {s.leaveBefore}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {dash.matchedRoutes.length ? (
        <section>
          <p className="mb-3 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--color-fg-muted)]">
            <Users className="size-3.5 text-[var(--color-brand)]" />
            Matched Captains
          </p>
          <div className="flex flex-col gap-2">
            {dash.matchedRoutes.slice(0, 4).map((r) => (
              <Link
                key={r.id}
                href={routes.suggestedRides}
                className="rounded-[16px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-4 py-3 transition hover:ring-1 hover:ring-[color-mix(in_srgb,var(--color-brand)_25%,transparent)]"
              >
                <p className="font-semibold">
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
    </div>
  );
}

function FindSetupPrompt({ onContinue }: { onContinue: () => void }) {
  return (
    <div className="flex flex-col gap-4 py-2">
      <h2 className="font-[family-name:var(--font-display)] text-[1.25rem] font-semibold">
        Finish your profile
      </h2>
      <p className="text-[14px] text-[var(--color-fg-muted)]">
        Company, designation, photo, and CNIC — same quick steps as onboarding.
      </p>
      <Button type="button" className="w-full" onClick={onContinue}>
        Continue setup
        <ArrowRight className="ml-2 size-4" />
      </Button>
    </div>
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
    <div className="flex flex-col gap-6 py-2">
      <section className="flex flex-col gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-brand)]">
            Need a seat
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-[1.25rem] font-semibold">
            Find a Captain
          </h2>
          <p className="mt-2 text-[14px] text-[var(--color-fg-muted)]">
            Matched drivers on your route. Send interest, chat, and pay.
          </p>
        </div>
        <Button
          type="button"
          size="lg"
          className="min-h-[48px] w-full"
          onClick={onBrowseRoutes}
        >
          Captains on my route
          <ArrowRight className="ml-2 size-4" />
        </Button>
        <Button asChild variant="ghost" className="w-full">
          <Link href={routes.suggestedRides}>Full discovery map</Link>
        </Button>
        <Button asChild variant="ghost" className="w-full">
          <Link href={routes.rideRequests}>My seat requests</Link>
        </Button>
      </section>

      <section className="flex flex-col gap-4 border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] pt-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-brand)]">
            Offer seats
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-[1.25rem] font-semibold">
            Register as Captain
          </h2>
          <p className="mt-2 text-[14px] text-[var(--color-fg-muted)]">
            4 steps — CNIC, license, vehicle photos, fuel average, and your
            per-km rate. Route charges show after you define your corridor.
          </p>
        </div>
        {captainRegistered ? (
          <>
            <p className="rounded-[14px] bg-[color-mix(in_srgb,var(--color-brand)_10%,transparent)] px-4 py-3 text-[13px] text-[var(--color-fg-muted)]">
              {captainPending
                ? "Registration submitted. Admin review is pending. You can still build your route."
                : "Vehicle registered. Define your route to see km and charges."}
            </p>
            <Button
              type="button"
              size="lg"
              className="min-h-[48px] w-full"
              onClick={onCaptainBuildRoute}
            >
              Define my route
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </>
        ) : (
          <Button
            type="button"
            size="lg"
            variant="outline"
            className="min-h-[48px] w-full"
            onClick={onCaptainRegister}
          >
            Start Captain registration
            <ArrowRight className="ml-2 size-4" />
          </Button>
        )}
      </section>
    </div>
  );
}

function HistoryTab({ dash }: { dash: RiderDashboard }) {
  const items = dash.rideHistory;
  if (!items.length) {
    return (
      <ComingSoonPanel
        title="Ride history"
        description="Completed and cancelled rides will appear here — All, Completed, and Canceled filters."
        icon={History}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-[family-name:var(--font-display)] text-[1.35rem] font-semibold">
        Recent rides
      </h2>
      <div className="flex flex-col gap-2">
        {items.map((h) => (
          <div
            key={h.requestId}
            className="rounded-[16px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-4 py-3"
          >
            <p className="font-medium">{h.driver.displayName}</p>
            <p className="mt-0.5 text-[13px] text-[var(--color-fg-muted)]">
              {h.pickup.address.split(",")[0]}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function RequestsTab({ dash }: { dash: RiderDashboard }) {
  const open = dash.openRequests;
  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-[family-name:var(--font-display)] text-[1.35rem] font-semibold">
        Seat requests
      </h2>
      <FareOffersPanel />
      {open.length ? (
        <div className="flex flex-col gap-2">
          {open.map((req) => (
            <Link
              key={req.requestId}
              href={routes.rideRequests}
              className="rounded-[16px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-4 py-3"
            >
              <p className="text-[12px] font-medium capitalize text-[var(--color-brand)]">
                {req.status}
              </p>
              <p className="mt-1 font-semibold">
                {req.driver.displayName}
                {req.driver.vehicle ? ` · ${req.driver.vehicle}` : ""}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-[14px] text-[var(--color-fg-muted)]">
          No open requests. Find a seat to send your first request.
        </p>
      )}
      <Button asChild variant="ghost">
        <Link href={routes.rideRequests}>Open all requests</Link>
      </Button>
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
        router.replace(routes.signIn);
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
