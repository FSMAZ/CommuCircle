"use client";

import { Loader2, MapPin, Route } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { routes } from "@/constants/routes";
import { CaptainMatchCard } from "@/features/dashboard/captain-match-card";
import {
  COMPANY_PREF_LABELS,
  type CompanyPrefFilter,
  type InterestState,
} from "@/features/dashboard/captain-match-types";
import { searchDiscovery } from "@/features/discovery/discovery-api";
import {
  allowedCompanyFilters,
  defaultCompanyFilter,
  mapDiscoveryToCaptainMatches,
  matchCaptainsForRider,
} from "@/features/dashboard/route-captain-matches";

type RouteCaptainsPanelProps = {
  riderCompanyPref?: CompanyPrefFilter | null;
  routeFrom?: string | null;
  routeTo?: string | null;
  homeLat?: number | null;
  homeLng?: number | null;
  workLat?: number | null;
  workLng?: number | null;
  /** Brief routing animation when opening from Find. */
  simulateRouting?: boolean;
  onChangeRoute?: () => void;
};

export function RouteCaptainsPanel({
  riderCompanyPref,
  routeFrom,
  routeTo,
  homeLat,
  homeLng,
  workLat,
  workLng,
  simulateRouting = false,
  onChangeRoute,
}: RouteCaptainsPanelProps) {
  const router = useRouter();
  const savedPref = defaultCompanyFilter(riderCompanyPref);
  const filterOptions = allowedCompanyFilters(riderCompanyPref);

  const [activeFilter, setActiveFilter] =
    useState<CompanyPrefFilter>(savedPref);
  const [interestById, setInterestById] = useState<
    Record<string, InterestState>
  >({});
  const [routing, setRouting] = useState(simulateRouting);
  const [apiCaptains, setApiCaptains] = useState<ReturnType<
    typeof mapDiscoveryToCaptainMatches
  > | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (!simulateRouting) {
      setRouting(false);
      return;
    }
    setRouting(true);
    const timer = window.setTimeout(() => setRouting(false), 1800);
    return () => window.clearTimeout(timer);
  }, [simulateRouting, routeFrom, routeTo]);

  useEffect(() => {
    if (
      homeLat == null ||
      homeLng == null ||
      workLat == null ||
      workLng == null
    ) {
      setApiCaptains(null);
      return;
    }
    let cancelled = false;
    setSearchError(null);
    void searchDiscovery({
      home: {
        address: routeFrom ?? "Start",
        lat: homeLat,
        lng: homeLng,
      },
      destination: {
        address: routeTo ?? "End",
        lat: workLat,
        lng: workLng,
      },
    })
      .then((res) => {
        if (cancelled) return;
        setApiCaptains(mapDiscoveryToCaptainMatches(res.items));
      })
      .catch(() => {
        if (!cancelled) {
          setApiCaptains([]);
          setSearchError("Could not load live matches right now.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [homeLat, homeLng, workLat, workLng, routeFrom, routeTo]);

  const demoCaptains = useMemo(
    () =>
      matchCaptainsForRider({
        riderPref: riderCompanyPref,
        activeFilter,
        riderRoute: { fromLabel: routeFrom, toLabel: routeTo },
        ensureDemoPreview: false,
      }),
    [activeFilter, riderCompanyPref, routeFrom, routeTo],
  );

  const captains = apiCaptains ?? demoCaptains;

  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col gap-4 pb-2">
      <header className="text-center sm:text-left">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-[var(--color-brand)] uppercase">
          Your route
        </p>
        <h2 className="mt-1 font-[family-name:var(--font-display)] text-[1.25rem] leading-tight font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
          Captains on your corridor
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
          Captains on your saved route, filtered by company preference
          {savedPref !== "mix" ? ` (${COMPANY_PREF_LABELS[savedPref]})` : ""}.
          {apiCaptains
            ? "Live matches from approved Captains on your corridor."
            : "Add map coordinates to your route for live matching."}
        </p>
        {routeFrom && routeTo ? (
          <p className="mt-2 rounded-[12px] bg-[color-mix(in_srgb,var(--color-brand)_8%,transparent)] px-3 py-2 text-[12px] font-medium text-[var(--color-fg)]">
            {routeFrom.split(",")[0]} → {routeTo.split(",")[0]}
          </p>
        ) : null}
      </header>

      <div
        className="grid grid-cols-3 gap-1 rounded-[14px] bg-[var(--color-bg-elevated)] p-1 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]"
        role="group"
        aria-label="Company preference filter"
      >
        {filterOptions.map((id) => (
          <button
            key={id}
            type="button"
            disabled={filterOptions.length === 1}
            onClick={() => setActiveFilter(id)}
            className={[
              "min-h-[44px] rounded-[10px] px-1 py-2 text-[11px] font-semibold transition sm:text-[12px]",
              activeFilter === id
                ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                : "text-[var(--color-fg-muted)]",
              filterOptions.length === 1 ? "cursor-default opacity-90" : "",
            ].join(" ")}
          >
            {COMPANY_PREF_LABELS[id]}
          </button>
        ))}
      </div>

      {routing ? (
        <div className="flex flex-col items-center gap-3 rounded-[16px] bg-[color-mix(in_srgb,var(--color-brand)_6%,transparent)] px-4 py-10 text-center">
          <Loader2 className="size-8 animate-spin text-[var(--color-brand)]" />
          <p className="text-[14px] font-semibold text-[var(--color-fg)]">
            Matching Captains on your route
          </p>
          <p className="max-w-xs text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
            Checking your corridor, schedule, and company preferences. This
            usually takes a moment.
          </p>
        </div>
      ) : !captains.length ? (
        <div className="rounded-[16px] bg-[var(--color-bg-elevated)] px-4 py-8 text-center shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
          <MapPin className="mx-auto size-8 text-[var(--color-fg-muted)]" />
          <p className="mt-3 text-[15px] font-semibold text-[var(--color-fg)]">
            No Captains available on this route yet
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
            We could not find an approved Captain on your saved corridor right
            now. Try adjusting your route, widening stops, or check back after
            launch as more drivers join.
          </p>
          {onChangeRoute ? (
            <button
              type="button"
              onClick={onChangeRoute}
              className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[var(--color-brand)] px-5 text-[13px] font-semibold text-[var(--color-on-brand)]"
            >
              <Route className="size-4" />
              Change route
            </button>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {captains.map((captain) => (
            <CaptainMatchCard
              key={captain.id}
              captain={captain}
              interestState={interestById[captain.id] ?? "none"}
              onShowInterest={() =>
                setInterestById((prev) => ({ ...prev, [captain.id]: "sent" }))
              }
              onAccept={() =>
                setInterestById((prev) => ({
                  ...prev,
                  [captain.id]: "accepted",
                }))
              }
              onDecline={() =>
                setInterestById((prev) => ({
                  ...prev,
                  [captain.id]: "declined",
                }))
              }
              onOpenChat={() =>
                router.push(`${routes.riderDashboard}?tab=chat`)
              }
            />
          ))}
        </div>
      )}

      <p className="text-center text-[11px] leading-relaxed text-[var(--color-fg-muted)]">
        Admin approval + Rs&nbsp;1 verification required before payment details
        go live. Show interest opens chat flow with Accept / Decline.
      </p>
    </div>
  );
}
