"use client";

import dynamic from "next/dynamic";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Clock3,
  Footprints,
  MapPinned,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { APP_NAME } from "@/constants/app";
import { PAYMENT_METHODS, type PaymentMethodId } from "@/constants/roles";
import { routes } from "@/constants/routes";
import { AuthGate } from "@/features/auth/auth-gate";
import { getMe, logoutAccount } from "@/features/auth/api";
import {
  createRideRequest,
  fetchDiscoveryBootstrap,
  searchDiscovery,
  type PartnerMode,
  type PopularArea,
} from "@/features/discovery/discovery-api";
import type {
  DiscoveryHints,
  DiscoveryMatch,
  DiscoveryPlace,
} from "@/features/discovery/types";

const DiscoveryMap = dynamic(
  () =>
    import("@/features/discovery/discovery-map").then(
      (mod) => mod.DiscoveryMap,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[200px] items-center justify-center bg-[#e8eef4] text-[14px] text-[var(--color-fg-muted)]">
        Loading map…
      </div>
    ),
  },
);
import { fetchOnboardingDraft } from "@/features/onboarding/api";
import {
  findAreaInCity,
  getCity,
  PAKISTAN_CITIES,
  searchCityAreas,
  type CityId,
} from "@/features/onboarding/pakistan-geo";
import { AreaLocationPicker } from "@/features/routes/map/area-location-picker";
import { mediaUrl } from "@/lib/media-url";
import { ApiError } from "@/services/api/client";

function resolveCityId(
  hints: DiscoveryHints | null,
  draftCityId?: string | null,
): CityId | null {
  if (draftCityId && getCity(draftCityId)) return draftCityId;
  if (hints?.cityId && getCity(hints.cityId)) return hints.cityId;
  const name = (hints?.cityName || "").trim().toLowerCase();
  if (name) {
    const hit = PAKISTAN_CITIES.find((c) => c.name.toLowerCase() === name);
    if (hit) return hit.id;
  }
  return null;
}

function placeFromAreaHint(
  areaName: string | null | undefined,
  cityId: CityId | null,
): DiscoveryPlace | null {
  const q = (areaName ?? "").trim();
  if (!q) return null;

  const tryCity = (id: CityId) => {
    const city = getCity(id);
    if (!city) return null;
    const exact = findAreaInCity(id, q);
    const fuzzy = exact ?? searchCityAreas(id, q, 3)[0];
    if (!fuzzy) return null;
    return {
      address: `${fuzzy.name}, ${city.name}`,
      lat: fuzzy.lat,
      lng: fuzzy.lng,
      placeId: null,
    } satisfies DiscoveryPlace;
  };

  if (cityId) {
    const hit = tryCity(cityId);
    if (hit) return hit;
  }

  for (const city of PAKISTAN_CITIES) {
    const hit = tryCity(city.id);
    if (hit) return hit;
  }
  return null;
}

function formatDistance(m: number) {
  if (m < 1000) return `${m} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

function RiderGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    void getMe()
      .then((me) => {
        if (me.hasVehicle !== false || !me.riderSetupCompleted) {
          router.replace(
            me.hasVehicle === true
              ? routes.driverDashboard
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

function MatchCard({
  match,
  selected,
  onSelect,
  index,
}: {
  match: DiscoveryMatch;
  selected: boolean;
  onSelect: () => void;
  index: number;
}) {
  const reduce = useReducedMotion();
  const avatar = mediaUrl(match.driver.avatarUrl);
  const carPhotos = (match.driver.photos ?? [])
    .map((p) => mediaUrl(p))
    .filter(Boolean) as string[];
  const scheduleLabel =
    match.scheduleMatch?.matched && match.scheduleMatch.days.length
      ? `Schedule match · ${match.scheduleMatch.days.join(" ")}`
      : null;

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: reduce ? 0 : index * 0.05, duration: 0.35 }}
      className={[
        "w-full rounded-[22px] p-5 text-left transition",
        selected
          ? "bg-[color-mix(in_srgb,var(--color-brand)_12%,var(--color-bg))] shadow-[0_0_0_1.5px_var(--color-brand)]"
          : "bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)]",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatar}
              alt=""
              className="size-12 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] text-[13px] font-semibold text-[var(--color-brand)]">
              {match.driver.displayName.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="font-[family-name:var(--font-display)] text-[1.05rem] font-extrabold tracking-[-0.02em] text-[var(--cc-color-1)]">
              {match.driver.displayName}
            </p>
            <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
              {match.driver.vehicle ||
                match.driver.vehicleType ||
                "Shared ride"}
              {match.driver.nicOnFile ? " · NIC on file" : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          {match.routeKind === "custom" ? (
            <span className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-fg)]">
              Custom route
            </span>
          ) : (
            <span className="rounded-full bg-[color-mix(in_srgb,var(--color-brand)_10%,transparent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-brand)]">
              Fixed schedule
            </span>
          )}
          <span className="rounded-full bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] px-2.5 py-1 text-[12px] font-semibold text-[var(--color-brand)]">
            {match.seatsAvailable} seat{match.seatsAvailable === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {carPhotos.length ? (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {carPhotos.slice(0, 4).map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={src}
              src={src}
              alt=""
              className="size-16 shrink-0 rounded-[12px] object-cover"
            />
          ))}
        </div>
      ) : null}

      {scheduleLabel ? (
        <p className="mt-3 inline-flex rounded-full bg-[color-mix(in_srgb,var(--color-brand)_10%,transparent)] px-2.5 py-1 text-[12px] font-semibold text-[var(--color-brand)]">
          {scheduleLabel}
        </p>
      ) : null}

      <p className="mt-3 text-[14px] font-medium text-[var(--color-fg)]">
        Pickup · {match.stopAddress.split(",")[0]}
      </p>
      <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
        {match.routePreview.from.split(",")[0]}
        <span className="mx-1.5">→</span>
        {match.routePreview.to.split(",")[0]}
      </p>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-[var(--color-fg-muted)]">
        <span className="inline-flex items-center gap-1">
          <Footprints className="size-3.5" />
          {formatDistance(match.distanceMeters)} · {match.walkingMinutes} min
          walk
        </span>
        {match.eta ? (
          <span className="inline-flex items-center gap-1">
            <Clock3 className="size-3.5" />
            ETA {match.eta}
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {match.trust.map((t) => (
          <span
            key={t.code}
            className={[
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
              t.ok
                ? "bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] text-[var(--color-brand)]"
                : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg-muted)]",
            ].join(" ")}
          >
            <ShieldCheck className="size-3" />
            {t.label}
          </span>
        ))}
      </div>

      <p className="mt-3 text-[12px] text-[var(--color-fg-muted)]">
        Price is agreed with the driver in chat — not set by the app.
      </p>

      {match.why ? (
        <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-fg)]">
          Why · {match.why}
        </p>
      ) : null}
    </motion.button>
  );
}

function RiderTabs({
  active,
  openCount,
}: {
  active: "home" | "find" | "requests" | "profile";
  openCount?: number;
}) {
  const item = (key: typeof active, href: string, label: string) => (
    <Link
      href={href}
      aria-current={active === key ? "page" : undefined}
      className={[
        "inline-flex min-h-11 items-center text-[13px] font-medium",
        active === key
          ? "text-[var(--color-brand)]"
          : "text-[var(--color-fg-muted)]",
      ].join(" ")}
    >
      {label}
    </Link>
  );

  return (
    <nav
      aria-label="Rider"
      className="flex flex-wrap items-center gap-x-3 sm:gap-x-4"
    >
      {item("home", routes.riderDashboard, "Home")}
      {item("find", routes.suggestedRides, "Find")}
      {item(
        "requests",
        routes.rideRequests,
        openCount ? `Requests (${openCount})` : "Requests",
      )}
      {item("profile", routes.riderProfile, "Profile")}
    </nav>
  );
}

const PARTNER_MODES: Array<{ id: PartnerMode; label: string }> = [
  { id: "all", label: "All" },
  { id: "car", label: "Car" },
  { id: "bike", label: "Bike" },
  { id: "rickshaw", label: "Rickshaw" },
  { id: "walk", label: "Walk" },
];

function PartnerModePicker({
  mode,
  onChange,
}: {
  mode: PartnerMode;
  onChange: (mode: PartnerMode) => void;
}) {
  return (
    <div className="mb-4">
      <p className="mb-2 text-[13px] font-medium text-[var(--color-fg-muted)]">
        Go with
      </p>
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Partner vehicle"
      >
        {PARTNER_MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={mode === item.id}
            onClick={() => onChange(item.id)}
            className={`rounded-full px-3 py-1.5 text-[12px] font-semibold ${
              mode === item.id
                ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function DiscoveryFlow() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const autoSearched = useRef(false);

  const [hints, setHints] = useState<DiscoveryHints | null>(null);
  const [popularAreas, setPopularAreas] = useState<PopularArea[]>([]);
  const [openCount, setOpenCount] = useState(0);
  const [home, setHome] = useState<DiscoveryPlace | null>(null);
  const [destination, setDestination] = useState<DiscoveryPlace | null>(null);
  const [sharedCityId, setSharedCityId] = useState<CityId | null>(null);
  const [radius, setRadius] = useState(2000);
  const [partnerMode, setPartnerMode] = useState<PartnerMode>("all");
  const [matches, setMatches] = useState<DiscoveryMatch[]>([]);
  const [emptyHint, setEmptyHint] = useState<string | null>(null);
  const [scannedCount, setScannedCount] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>("cash");
  const [paymentAccount, setPaymentAccount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"locate" | "results">("locate");
  const [busyOut, setBusyOut] = useState(false);
  const [showMap, setShowMap] = useState(false);

  async function runSearch(
    nextHome: DiscoveryPlace,
    nextDest: DiscoveryPlace,
    nextRadius: number,
    nextMode: PartnerMode = partnerMode,
  ) {
    setSearching(true);
    setError(null);
    try {
      const result = await searchDiscovery({
        home: nextHome,
        destination: nextDest,
        radiusMeters: nextRadius,
        partnerMode: nextMode,
      });
      setMatches(result.items);
      setEmptyHint(result.emptyHint);
      setScannedCount(result.scannedRouteCount ?? 0);
      setSelectedId(result.items[0]?.id ?? null);
      setShowMap(result.items.length > 0);
      setPhase("results");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Search failed.");
    } finally {
      setSearching(false);
    }
  }

  useEffect(() => {
    void (async () => {
      try {
        const [data, draft] = await Promise.all([
          fetchDiscoveryBootstrap(),
          fetchOnboardingDraft().catch(() => null),
        ]);
        setHints(data.hints);
        setPopularAreas(data.popularAreas ?? []);
        setOpenCount(data.openRequestCount);
        const nextRadius = Math.max(1500, data.hints.defaultRadiusMeters);
        setRadius(nextRadius);
        const city = resolveCityId(data.hints, draft?.commutePrefs?.cityId);
        if (city) setSharedCityId(city);

        const fromHint =
          data.hints.pickupArea ||
          data.hints.commuteRoute?.from ||
          data.hints.homeArea;
        const toHint =
          data.hints.dropoffArea ||
          data.hints.commuteRoute?.to ||
          data.hints.workArea;

        const nextHome = placeFromAreaHint(fromHint, city);
        const nextDest = placeFromAreaHint(toHint, city);
        if (nextHome) setHome(nextHome);
        if (nextDest) setDestination(nextDest);

        if (nextHome && nextDest && !autoSearched.current) {
          autoSearched.current = true;
          await runSearch(nextHome, nextDest, nextRadius);
        }
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : "Couldn’t open discovery.",
        );
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- bootstrap once
  }, []);

  async function onFind() {
    if (!home || !destination) return;
    await runSearch(home, destination, radius);
  }

  async function onRequest() {
    const match = matches.find((m) => m.id === selectedId);
    if (!match || !home || !destination) return;
    setRequesting(true);
    setError(null);
    try {
      const req = await createRideRequest({
        dailyRouteId: match.dailyRouteId,
        stopId: match.stopId,
        home,
        destination,
        walkMeters: match.distanceMeters,
        walkMinutes: match.walkingMinutes,
        paymentMethod,
        paymentAccount:
          paymentMethod === "cash" ? null : paymentAccount.trim() || null,
      });
      router.push(routes.rideRequest(req.id));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Couldn’t send request.",
      );
      setRequesting(false);
    }
  }

  async function onLogout() {
    setBusyOut(true);
    try {
      await logoutAccount();
    } catch {
      // continue
    }
    router.replace(routes.signIn);
  }

  const selected = matches.find((m) => m.id === selectedId) ?? null;

  if (phase === "results") {
    return (
      <div className="relative flex min-h-svh flex-col bg-[var(--color-bg)]">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-[color-mix(in_srgb,var(--color-bg)_92%,transparent)] px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur">
          <button
            type="button"
            aria-label="Back"
            onClick={() => setPhase("locate")}
            className="flex size-10 items-center justify-center rounded-full text-[var(--color-fg)] hover:bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
          >
            <ArrowLeft className="size-5" />
          </button>
          <div className="min-w-0 text-center">
            <p className="truncate text-[14px] font-semibold text-[var(--color-fg)]">
              {matches.length
                ? `${matches.length} seat${matches.length === 1 ? "" : "s"} nearby`
                : "No seats yet"}
            </p>
            <p className="truncate text-[12px] text-[var(--color-fg-muted)]">
              {home?.address.split(",")[0]} →{" "}
              {destination?.address.split(",")[0]}
            </p>
          </div>
          <Link
            href={routes.rideRequests}
            className="inline-flex min-h-11 shrink-0 items-center text-[13px] font-medium text-[var(--color-brand)]"
          >
            Requests
          </Link>
        </header>

        {showMap && matches.length > 0 ? (
          <div className="relative h-[38vh] min-h-[200px] shrink-0 border-b border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] md:h-[42vh]">
            <DiscoveryMap
              home={home}
              destination={destination}
              matches={matches}
              selectedId={selectedId}
              onSelectMatch={setSelectedId}
            />
          </div>
        ) : null}

        <section className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <PartnerModePicker
            mode={partnerMode}
            onChange={(mode) => {
              setPartnerMode(mode);
              if (home && destination) {
                void runSearch(home, destination, radius, mode);
              }
            }}
          />
          {matches.length > 0 ? (
            <p className="mb-3 text-[13px] text-[var(--color-fg-muted)]">
              Tap a person, review why they fit, then request a seat. After they
              accept, you can call in one tap.
            </p>
          ) : (
            <div className="mb-4 rounded-[22px] bg-[var(--color-bg-elevated)] p-5 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
              <p className="font-[family-name:var(--font-display)] text-[1.15rem] font-extrabold text-[var(--cc-color-1)]">
                No seats on this path yet
              </p>
              <p className="mt-2 text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
                {emptyHint ||
                  "When someone sharing seats publishes the same corridor, they show up here with pickup details."}
              </p>
              {scannedCount > 0 ? (
                <p className="mt-2 text-[12px] text-[var(--color-fg-muted)]">
                  Checked {scannedCount} published drive
                  {scannedCount === 1 ? "" : "s"} — none close enough to your
                  pins.
                </p>
              ) : (
                <p className="mt-2 text-[12px] text-[var(--color-fg-muted)]">
                  Tip: on the other account, open the share-car dashboard once
                  so the daily drive publishes automatically.
                </p>
              )}
            </div>
          )}

          <div className="flex flex-col gap-3">
            {matches.map((match, index) => (
              <MatchCard
                key={match.id}
                match={match}
                index={index}
                selected={selectedId === match.id}
                onSelect={() => setSelectedId(match.id)}
              />
            ))}
          </div>

          {selected?.reasons?.length ? (
            <div className="mt-4 rounded-[18px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
              <p className="text-[13px] font-medium text-[var(--color-fg)]">
                Why this ride
              </p>
              <ul className="mt-2 flex flex-col gap-1.5">
                {selected.reasons.slice(0, 4).map((reason) => (
                  <li
                    key={reason}
                    className="flex items-start gap-2 text-[13px] text-[var(--color-fg-muted)]"
                  >
                    <Check className="mt-0.5 size-3.5 shrink-0 text-[var(--color-brand)]" />
                    {reason}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {error ? (
            <p
              className="mt-3 text-[13px] text-[var(--color-danger)]"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <div className="mt-4 flex flex-col gap-2">
            {selected ? (
              <>
                <p className="text-[12px] font-semibold text-[var(--color-fg-muted)]">
                  How you’ll pay
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {PAYMENT_METHODS.map((m) => {
                    const on = paymentMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={[
                          "rounded-[14px] px-2 py-2.5 text-center text-[12px] font-semibold transition",
                          on
                            ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                            : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg)]",
                        ].join(" ")}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
                {paymentMethod !== "cash" ? (
                  <input
                    className="h-11 w-full rounded-[14px] bg-[var(--color-bg-elevated)] px-3 text-[14px] text-[var(--color-fg)] ring-1 ring-[var(--color-border)] outline-none focus:ring-2 focus:ring-[var(--cc-color-3)]"
                    placeholder={`${paymentMethod === "easypaisa" ? "EasyPaisa" : "JazzCash"} number`}
                    value={paymentAccount}
                    onChange={(e) => setPaymentAccount(e.target.value)}
                    inputMode="tel"
                  />
                ) : (
                  <p className="text-[12px] text-[var(--color-fg-muted)]">
                    Pay the Captain in cash at pickup.
                  </p>
                )}
                <Button
                  type="button"
                  size="lg"
                  className="w-full"
                  disabled={requesting}
                  onClick={() => void onRequest()}
                >
                  {requesting ? "Sending…" : "Request this seat"}
                </Button>
              </>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="lg"
              className="w-full"
              onClick={() => setPhase("locate")}
            >
              Change places
            </Button>
            {matches.length > 0 ? (
              <button
                type="button"
                onClick={() => setShowMap((v) => !v)}
                className="inline-flex items-center justify-center gap-1.5 py-2 text-[13px] font-medium text-[var(--color-fg-muted)]"
              >
                <MapPinned className="size-3.5" />
                {showMap ? "Hide map" : "Show map"}
              </button>
            ) : null}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="relative min-h-svh bg-[var(--color-bg)]">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_45%_at_50%_-10%,color-mix(in_srgb,var(--color-brand)_12%,transparent),transparent)]"
        aria-hidden
      />

      <header className="relative z-10 mx-auto flex w-full max-w-lg items-center justify-between px-5 pt-6">
        <Link
          href={routes.riderDashboard}
          className="inline-flex min-h-11 items-center font-[family-name:var(--font-display)] text-[15px] font-extrabold tracking-tight text-[var(--cc-color-1)]"
        >
          {APP_NAME}
        </Link>
        <div className="flex items-center gap-3 sm:gap-4">
          <RiderTabs active="find" openCount={openCount} />
          <button
            type="button"
            onClick={() => void onLogout()}
            disabled={busyOut}
            aria-label="Sign out"
            className="-mx-1 inline-flex min-h-11 items-center px-1 text-[13px] text-[var(--color-fg-muted)]"
          >
            {busyOut ? "…" : "Out"}
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-lg px-5 pt-8 pb-28">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <p className="text-[13px] font-medium tracking-[0.14em] text-[var(--color-brand)] uppercase">
            Find a seat
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-[1.85rem] leading-[1.12] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
            Where are you going?
          </h1>
          <p className="mt-3 max-w-[34ch] text-[15px] leading-relaxed text-[var(--color-fg-muted)]">
            Pick home and destination. We show people already driving that
            corridor with pickup details and a one-tap seat request.
          </p>

          {sharedCityId && getCity(sharedCityId) ? (
            <p className="mt-3 text-[13px] text-[var(--color-brand)]">
              City · {getCity(sharedCityId)!.name}
            </p>
          ) : null}

          {hints?.pickupArea || hints?.homeArea ? (
            <p className="mt-2 text-[12px] text-[var(--color-fg-muted)]">
              Prefilling from your saved corridor
              {hints.pickupArea || hints.homeArea
                ? ` · ${hints.pickupArea || hints.homeArea}`
                : ""}
              {hints.dropoffArea || hints.workArea
                ? ` → ${hints.dropoffArea || hints.workArea}`
                : ""}
            </p>
          ) : null}

          {popularAreas.length ? (
            <div className="mt-4">
              <p className="text-[12px] font-medium text-[var(--color-fg-muted)]">
                Growing corridors nearby
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {popularAreas.slice(0, 8).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setHome({
                        address: a.cityName
                          ? `${a.name}, ${a.cityName}`
                          : a.name,
                        lat: a.lat,
                        lng: a.lng,
                      });
                    }}
                    className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3 py-1.5 text-[12px] font-medium text-[var(--color-fg)]"
                  >
                    {a.name}
                    <span className="ml-1 text-[var(--color-fg-muted)]">
                      ·{a.useCount}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-8 flex flex-col gap-6">
            <AreaLocationPicker
              id="discover-home"
              label="Home / pickup"
              enableCurrentLocation
              sharedCityId={sharedCityId}
              initialCityId={sharedCityId}
              onSharedCityChange={setSharedCityId}
              selectedLabel={home?.address ?? null}
              onPlace={(p) =>
                setHome({
                  address: p.address,
                  lat: p.lat,
                  lng: p.lng,
                  placeId: p.placeId,
                })
              }
            />
            <AreaLocationPicker
              id="discover-dest"
              label="Destination"
              enableCurrentLocation
              sharedCityId={sharedCityId}
              initialCityId={sharedCityId}
              onSharedCityChange={setSharedCityId}
              selectedLabel={destination?.address ?? null}
              onPlace={(p) =>
                setDestination({
                  address: p.address,
                  lat: p.lat,
                  lng: p.lng,
                  placeId: p.placeId,
                })
              }
            />

            <PartnerModePicker mode={partnerMode} onChange={setPartnerMode} />

            <div>
              <label
                htmlFor="discover-radius"
                className="mb-1.5 block text-[13px] font-medium text-[var(--color-fg-muted)]"
              >
                Pickup search radius · {radius} m
              </label>
              <input
                id="discover-radius"
                type="range"
                min={500}
                max={3000}
                step={100}
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                className="w-full accent-[var(--color-brand)]"
              />
            </div>
          </div>

          {error ? (
            <p
              className="mt-4 text-[13px] text-[var(--color-danger)]"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <div className="mt-8">
            <Button
              type="button"
              size="lg"
              className="w-full"
              disabled={!home || !destination || searching}
              onClick={() => void onFind()}
            >
              {searching ? "Matching…" : "Show matching seats"}
            </Button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}

export function DiscoveryPage() {
  return (
    <AuthGate expectStep="ready">
      <RiderGate>
        <DiscoveryFlow />
      </RiderGate>
    </AuthGate>
  );
}
