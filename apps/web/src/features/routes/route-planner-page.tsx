"use client";

import { Button } from "@commucircle/ui";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { routes } from "@/constants/routes";
import { AuthGate } from "@/features/auth/auth-gate";
import { getMe } from "@/features/auth/api";
import { reverseGeocodePlace } from "@/features/location/location-utils";
import {
  cityIdNearPlace,
  mergeAutoStops,
  placeFromCatalogCoords,
  suggestCorridorStops,
  suggestionsToDraftStops,
  type CorridorSuggestion,
} from "@/features/routes/suggest-corridor-stops";
import {
  RouteBuilderPanel,
  type MapPickTarget,
} from "@/features/routes/map/route-builder-panel";
import { RouteFarePanel } from "@/features/routes/map/route-fare-panel";
import { DEFAULT_KM_PER_LITER, type FuelType } from "@/lib/commute-pricing";
import {
  LeafletRouteMap,
  RouteMapCanvas,
} from "@/features/routes/map/route-map-canvas";
import "@/features/routes/map/route-map.css";
import { ScheduleEditor } from "@/features/routes/map/schedule-editor";
import { SeatsControl } from "@/features/routes/map/seats-control";
import {
  createDailyRoute,
  getDailyRoute,
  listDailyRoutes,
  updateDailyRoute,
} from "@/features/routes/routes-api";
import {
  draftFromRoute,
  emptyDraft,
  useRouteDraft,
} from "@/features/routes/use-route-draft";
import {
  useOsrmRoute,
  type RouteRoutingState,
} from "@/features/routes/use-osrm-route";
import type { PlacePoint } from "@/features/routes/types";
import { canAccessCaptainApp } from "@/features/auth/captain-access";
import { ApiError } from "@/services/api/client";
import type { MeResponse } from "@/types/api";
import type { CityId } from "@/features/onboarding/pakistan-geo";

type PendingPick = {
  lat: number;
  lng: number;
  address: string;
  loading: boolean;
};

function formatDistance(meters: number | null) {
  if (!meters) return null;
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function formatDuration(seconds: number | null) {
  if (!seconds) return null;
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
}

function PlannerInner({ routeId }: { routeId?: string }) {
  const router = useRouter();
  const {
    draft,
    setDraft,
    setHome,
    setDestination,
    updateStop,
    removeStop,
    reorderStop,
    addEmptyStop,
    setRouteKind,
    setScheduleMode,
    toggleDay,
    setRouteGeometry,
    canSave,
    toPayload,
  } = useRouteDraft();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickTarget, setPickTarget] = useState<MapPickTarget | null>(null);
  const [pendingPick, setPendingPick] = useState<PendingPick | null>(null);
  const [panel, setPanel] = useState<"stops" | "schedule" | "fares">("stops");
  const [fuelType, setFuelType] = useState<FuelType>("petrol");
  const [kmPerLiter, setKmPerLiter] = useState<number>(
    DEFAULT_KM_PER_LITER.petrol,
  );
  const [sharedCityId, setSharedCityId] = useState<CityId | null>(null);
  const [suggestions, setSuggestions] = useState<CorridorSuggestion[]>([]);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [routingState, setRoutingState] = useState<RouteRoutingState>({
    loading: false,
    provider: null,
  });

  useOsrmRoute(draft, setRouteGeometry, setRoutingState);

  const applyCorridor = useCallback(
    (home: PlacePoint, destination: PlacePoint) => {
      const next = suggestCorridorStops(home, destination, {
        min: 6,
        max: 10,
      });
      setSuggestions(next);
      // Predefined stops are offered on the map as tappable pins — not force-added.
      // The Circler/Captain picks the boarding points they actually use.
      setCheckedIds(new Set());
      const from = home.address.split(",")[0] ?? "Home";
      const to = destination.address.split(",")[0] ?? "Destination";
      const city = cityIdNearPlace(home) ?? cityIdNearPlace(destination);
      if (city) setSharedCityId(city);
      setDraft((d) => ({
        ...d,
        home,
        destination,
        stops: mergeAutoStops(d.stops, []),
        name: d.name.trim() ? d.name : `${from} → ${to}`,
      }));
    },
    [setDraft],
  );

  const onHome = useCallback(
    (place: PlacePoint) => {
      setDraft((d) => {
        if (d.destination) {
          queueMicrotask(() => applyCorridor(place, d.destination!));
          return d;
        }
        const city = cityIdNearPlace(place);
        if (city) setSharedCityId(city);
        return { ...d, home: place };
      });
    },
    [applyCorridor, setDraft],
  );

  const onDestination = useCallback(
    (place: PlacePoint) => {
      setDraft((d) => {
        if (d.home) {
          queueMicrotask(() => applyCorridor(d.home!, place));
          return d;
        }
        const city = cityIdNearPlace(place);
        if (city) setSharedCityId(city);
        return { ...d, destination: place };
      });
    },
    [applyCorridor, setDraft],
  );

  const replaceCorridorLocation = useCallback(
    (id: string, place: PlacePoint) => {
      setSuggestions((prev) =>
        prev.map((s) => {
          if (s.id !== id) return s;
          return {
            ...s,
            area: {
              ...s.area,
              name: place.address.split(",")[0] ?? s.area.name,
              lat: place.lat,
              lng: place.lng,
            },
            address: place.address,
            lat: place.lat,
            lng: place.lng,
          };
        }),
      );

      setDraft((d) => ({
        ...d,
        stops: d.stops.map((st) =>
          st.clientId === id
            ? {
                ...st,
                address: place.address,
                lat: place.lat,
                lng: place.lng,
                placeId: place.placeId ?? null,
              }
            : st,
        ),
      }));

      const city = cityIdNearPlace(place);
      if (city) setSharedCityId(city);
    },
    [setDraft],
  );

  const handleRemoveStop = useCallback(
    (clientId: string) => {
      removeStop(clientId);
      if (clientId.startsWith("auto-")) {
        const next = new Set(checkedIds);
        next.delete(clientId);
        setCheckedIds(next);
      }
    },
    [checkedIds, removeStop],
  );

  // Tap a pre-defined boarding point on the map → add it to the route.
  const addPredefinedStop = useCallback(
    (id: string) => {
      const sug = suggestions.find((s) => s.id === id);
      if (!sug) return;
      setDraft((d) => {
        if (d.stops.some((s) => s.clientId === id)) return d;
        return {
          ...d,
          stops: mergeAutoStops(
            d.stops,
            suggestionsToDraftStops([sug], new Set([id])),
          ),
        };
      });
      setCheckedIds((prev) => {
        const next = new Set(prev);
        next.add(id);
        return next;
      });
    },
    [suggestions, setDraft],
  );

  // Predefined pins = corridor suggestions not already on the route (by id or
  // by proximity to an existing stop), so we never stack a pin on a chosen one.
  const predefinedStops = useMemo(() => {
    const active = draft.stops.filter((s) => s.address.trim());
    return suggestions
      .filter((s) => !active.some((st) => st.clientId === s.id))
      .filter(
        (s) =>
          !active.some(
            (st) =>
              Math.abs(st.lat - s.lat) < 0.0025 &&
              Math.abs(st.lng - s.lng) < 0.0025,
          ),
      )
      .map((s) => ({
        id: s.id,
        lat: s.lat,
        lng: s.lng,
        label: s.area.name,
        sublabel: s.cityName,
      }));
  }, [suggestions, draft.stops]);

  const applyPick = useCallback(
    (place: PlacePoint) => {
      if (!pickTarget) return;
      if (pickTarget.kind === "home") onHome(place);
      else if (pickTarget.kind === "destination") onDestination(place);
      else {
        updateStop(pickTarget.clientId, {
          address: place.address,
          lat: place.lat,
          lng: place.lng,
          placeId: place.placeId ?? null,
        });
        if (pickTarget.clientId.startsWith("auto-")) {
          replaceCorridorLocation(pickTarget.clientId, place);
        }
      }
      setPickTarget(null);
      setPendingPick(null);
    },
    [onDestination, onHome, pickTarget, replaceCorridorLocation, updateStop],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (routeId) {
          const route = await getDailyRoute(routeId);
          if (!cancelled) {
            setDraft(draftFromRoute(route));
            const city =
              cityIdNearPlace(route.home) ?? cityIdNearPlace(route.destination);
            if (city) setSharedCityId(city);
            if (route.home && route.destination) {
              const next = suggestCorridorStops(route.home, route.destination);
              setSuggestions(next);
              // Pre-check suggestions that already exist on the saved route.
              const ids = new Set(
                next
                  .filter((s) =>
                    route.stops.some(
                      (st) =>
                        Math.abs(st.lat - s.lat) < 0.002 &&
                        Math.abs(st.lng - s.lng) < 0.002,
                    ),
                  )
                  .map((s) => s.id),
              );
              if (!ids.size) {
                for (const s of next) ids.add(s.id);
              }
              setCheckedIds(ids);
            }
          }
        } else {
          const { hints } = await listDailyRoutes();
          if (!cancelled) {
            // Start with a blank canvas — the Captain sets their own start,
            // stops and destination on the map. Nothing is pre-made.
            setDraft(emptyDraft(hints));
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError ? err.message : "Couldn’t load planner.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [routeId, setDraft]);

  const onMapPick = useCallback(
    ({ lat, lng }: { lat: number; lng: number }) => {
      if (!pickTarget) return;
      setPendingPick({
        lat,
        lng,
        address: "Finding this address…",
        loading: true,
      });

      void reverseGeocodePlace(lat, lng)
        .then((remote) => {
          const fallback = placeFromCatalogCoords(lat, lng);
          setPendingPick({
            lat,
            lng,
            address: remote?.label || fallback.address,
            loading: false,
          });
        })
        .catch(() => {
          const fallback = placeFromCatalogCoords(lat, lng);
          setPendingPick({
            lat: fallback.lat,
            lng: fallback.lng,
            address: fallback.address,
            loading: false,
          });
        });
    },
    [pickTarget],
  );

  const cancelMapPick = useCallback(() => {
    setPickTarget(null);
    setPendingPick(null);
  }, []);

  async function onSave() {
    const payload = toPayload();
    if (!payload) return;
    setSaving(true);
    setError(null);
    try {
      if (routeId) {
        await updateDailyRoute(routeId, payload);
      } else {
        await createDailyRoute(payload);
      }
      router.replace(routes.driverDashboard);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t save route.");
      setSaving(false);
    }
  }

  const stopCount = useMemo(
    () => draft.stops.filter((s) => s.address.trim()).length,
    [draft.stops],
  );

  const pickModeForMap = pickTarget
    ? pickTarget.kind === "home"
      ? "home"
      : pickTarget.kind === "destination"
        ? "destination"
        : "pickup"
    : null;

  const pickTargetLabel =
    pickTarget?.kind === "home"
      ? "start"
      : pickTarget?.kind === "destination"
        ? "destination"
        : pickTarget?.kind === "stop"
          ? "stop"
          : "";

  if (loading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-[15px] text-[var(--color-fg-muted)]">
          Opening planner…
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-svh flex-col overflow-hidden bg-[var(--color-bg)] lg:flex-row">
      {/* Left sidebar — route editor */}
      <aside className="order-2 flex w-full flex-col border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[var(--color-bg)] lg:order-1 lg:h-full lg:w-[min(420px,36vw)] lg:shrink-0 lg:border-t-0 lg:border-r">
        <div className="flex items-center gap-2 border-b border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-4 py-3">
          <Link
            href={routes.driverDashboard}
            className="flex size-10 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg)]"
            aria-label="Back to dashboard"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold text-[var(--color-fg)]">
              Route builder
            </p>
            <p className="truncate text-[12px] text-[var(--color-fg-muted)]">
              {formatDistance(draft.distanceMeters) ?? "Set your corridor"}
              {draft.durationSeconds
                ? ` · ${formatDuration(draft.durationSeconds)}`
                : ""}
            </p>
          </div>
        </div>

        <div className="flex gap-1 border-b border-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3 py-2">
          {(
            [
              ["stops", "Route"],
              ["fares", "Fares"],
              ["schedule", "Schedule"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPanel(id)}
              className={[
                "min-h-9 flex-1 rounded-[10px] text-[13px] font-semibold transition",
                panel === id
                  ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                  : "text-[var(--color-fg-muted)] hover:bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)]",
              ].join(" ")}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-x-visible overflow-y-auto px-4 py-3">
          {panel === "stops" ? (
            <div className="flex flex-col gap-3 pb-2">
              <RouteBuilderPanel
                home={draft.home}
                destination={draft.destination}
                stops={draft.stops}
                sharedCityId={sharedCityId}
                pickTarget={pickTarget}
                distanceLabel={formatDistance(draft.distanceMeters)}
                durationLabel={formatDuration(
                  draft.durationInTrafficSeconds ?? draft.durationSeconds,
                )}
                onHomeChange={onHome}
                onDestinationChange={onDestination}
                onClearHome={() => setHome(null)}
                onClearDestination={() => setDestination(null)}
                onStopChange={(clientId, place) => {
                  updateStop(clientId, {
                    address: place.address,
                    lat: place.lat,
                    lng: place.lng,
                    placeId: place.placeId ?? null,
                  });
                  if (clientId.startsWith("auto-")) {
                    replaceCorridorLocation(clientId, place);
                  }
                }}
                onAddStop={addEmptyStop}
                onRemoveStop={handleRemoveStop}
                onReorderStop={reorderStop}
                onPickTarget={setPickTarget}
              />

              <details className="rounded-[14px] bg-[var(--color-bg-elevated)] px-3 py-2 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
                <summary className="cursor-pointer text-[13px] font-semibold text-[var(--color-fg)]">
                  Route options
                </summary>
                <div className="mt-3 flex flex-col gap-3">
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, name: e.target.value }))
                    }
                    placeholder="Route name (optional)"
                    className="h-11 w-full rounded-[12px] bg-[var(--color-bg-elevated)] px-3 text-[14px] ring-1 ring-[var(--color-border)] outline-none focus:ring-2 focus:ring-[var(--cc-color-3)]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ["fixed", "Fixed"],
                        ["custom", "Custom"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setRouteKind(id)}
                        className={[
                          "min-h-10 rounded-[12px] text-[13px] font-semibold",
                          draft.routeKind === id
                            ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                            : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]",
                        ].join(" ")}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </details>
            </div>
          ) : panel === "fares" ? (
            <div className="flex flex-col gap-3 pb-2">
              <div className="rounded-[16px] bg-[var(--color-bg-elevated)] p-3.5 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
                <p className="text-[12px] font-semibold tracking-[0.08em] text-[var(--color-fg-muted)] uppercase">
                  Your vehicle
                </p>
                <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
                  We compute fares from fuel price ÷ your mileage. Adjust these
                  to match your car or bike.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1 text-[12px] font-medium text-[var(--color-fg)]">
                    Fuel
                    <select
                      value={fuelType}
                      onChange={(e) => {
                        const next = e.target.value as FuelType;
                        setFuelType(next);
                        setKmPerLiter(DEFAULT_KM_PER_LITER[next]);
                      }}
                      className="h-11 rounded-[12px] bg-[var(--color-bg-elevated)] px-3 text-[14px] ring-1 ring-[var(--color-border)] outline-none focus:ring-2 focus:ring-[var(--cc-color-3)]"
                    >
                      <option value="petrol">Petrol</option>
                      <option value="diesel">Diesel</option>
                      <option value="cng">CNG</option>
                      <option value="hybrid">Hybrid</option>
                      <option value="electric">Electric</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-[12px] font-medium text-[var(--color-fg)]">
                    Mileage (km/L)
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={kmPerLiter || ""}
                      onChange={(e) =>
                        setKmPerLiter(Math.max(0, Number(e.target.value)))
                      }
                      className="h-11 rounded-[12px] bg-[var(--color-bg-elevated)] px-3 text-[14px] ring-1 ring-[var(--color-border)] outline-none focus:ring-2 focus:ring-[var(--cc-color-3)]"
                    />
                  </label>
                </div>
              </div>
              <RouteFarePanel
                home={draft.home}
                destination={draft.destination}
                stops={draft.stops}
                vehicle={{ fuelType, kmPerLiter: kmPerLiter || null }}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-4 pb-2">
              <ScheduleEditor
                mode={draft.scheduleMode}
                days={draft.scheduleDays}
                leaveAfter={draft.home?.arrivalTime ?? "08:00"}
                leaveBefore={draft.destination?.arrivalTime ?? "09:30"}
                onMode={setScheduleMode}
                onToggleDay={toggleDay}
                onLeaveAfter={(value) =>
                  setHome(
                    draft.home ? { ...draft.home, arrivalTime: value } : null,
                  )
                }
                onLeaveBefore={(value) =>
                  setDestination(
                    draft.destination
                      ? { ...draft.destination, arrivalTime: value }
                      : null,
                  )
                }
              />
              <SeatsControl
                value={draft.seatsAvailable}
                onChange={(seatsAvailable) =>
                  setDraft((d) => ({ ...d, seatsAvailable }))
                }
              />
            </div>
          )}

          {error ? (
            <p
              className="mt-2 text-[13px] text-[var(--color-danger)]"
              role="alert"
            >
              {error}
            </p>
          ) : null}
        </div>

        <div className="border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] p-4">
          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={!canSave || saving}
            onClick={() => void onSave()}
          >
            {saving
              ? "Saving…"
              : stopCount
                ? `Save route · ${stopCount} stops`
                : "Save route"}
          </Button>
        </div>
      </aside>

      {/* Map canvas — full height on desktop */}
      <div className="relative order-1 min-h-[42vh] flex-1 lg:order-2 lg:min-h-[480px]">
        <RouteMapCanvas className="absolute inset-0 h-full min-h-[42vh]">
          <LeafletRouteMap
            draft={draft}
            pickMode={pickModeForMap}
            routeLoading={routingState.loading}
            routeProvider={routingState.provider}
            predefinedStops={predefinedStops}
            onAddPredefinedStop={addPredefinedStop}
            pendingPick={
              pendingPick
                ? { lat: pendingPick.lat, lng: pendingPick.lng }
                : null
            }
            onMapPick={onMapPick}
            onHomeMove={(place) => onHome(place)}
            onDestinationMove={(place) => onDestination(place)}
            onStopMove={(clientId, place) =>
              updateStop(clientId, {
                lat: place.lat,
                lng: place.lng,
                address: place.address,
              })
            }
            cityId={sharedCityId}
          />
        </RouteMapCanvas>

        {pickTarget && !pendingPick ? (
          <div className="absolute inset-x-0 top-4 z-[500] flex justify-center px-4">
            <div className="flex items-center gap-2 rounded-full bg-[var(--color-brand)] px-4 py-2.5 text-[13px] font-medium text-[var(--color-on-brand)] shadow-lg">
              <span>Tap map to set {pickTargetLabel}</span>
              <button
                type="button"
                onClick={cancelMapPick}
                className="rounded-full bg-[color-mix(in_srgb,var(--color-on-brand)_20%,transparent)] px-2.5 py-0.5 text-[12px]"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}

        {pendingPick ? (
          <div className="absolute inset-x-0 bottom-4 z-[500] flex justify-center px-4">
            <div className="w-full max-w-sm rounded-[20px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[var(--color-bg)] p-4 shadow-xl">
              <p className="text-[11px] font-semibold tracking-[0.12em] text-[var(--color-brand)] uppercase">
                Selected location
              </p>
              <p className="mt-2 text-[14px] leading-snug text-[var(--color-fg)]">
                {pendingPick.loading
                  ? "Finding nearest address…"
                  : pendingPick.address}
              </p>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPendingPick(null);
                    setPickTarget(pickTarget);
                  }}
                  className="min-h-11 flex-1 rounded-[14px] bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] text-[13px] font-semibold"
                >
                  Choose again
                </button>
                <button
                  type="button"
                  disabled={pendingPick.loading}
                  onClick={() =>
                    applyPick({
                      address: pendingPick.address,
                      lat: pendingPick.lat,
                      lng: pendingPick.lng,
                      placeId: null,
                      radiusMeters: 250,
                      arrivalTime: null,
                    })
                  }
                  className="min-h-11 flex-1 rounded-[14px] bg-[var(--color-brand)] text-[13px] font-semibold text-[var(--color-on-brand)] disabled:opacity-50"
                >
                  Use this location
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function DriverRoutesGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    void getMe()
      .then((me) => {
        if (!canAccessCaptainApp(me)) {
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

export function RoutePlannerPage({ routeId }: { routeId?: string }) {
  return (
    <AuthGate expectStep="ready">
      <DriverRoutesGate>
        <PlannerInner routeId={routeId} />
      </DriverRoutesGate>
    </AuthGate>
  );
}
