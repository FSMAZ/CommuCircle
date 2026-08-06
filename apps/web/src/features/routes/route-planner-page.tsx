"use client";

import { Button } from "@commucircle/ui";
import { ArrowLeft, MapPinPlus } from "lucide-react";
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
import { getCity, type CityId } from "@/features/onboarding/pakistan-geo";
import {
  getGoogleMapsApiKey,
  GoogleMapsProvider,
} from "@/features/routes/map/google-maps-provider";
import { AreaLocationPicker } from "@/features/routes/map/area-location-picker";
import { CorridorStopsPicker } from "@/features/routes/map/corridor-stops-picker";
import { RouteMap } from "@/features/routes/map/route-map";
import { ScheduleEditor } from "@/features/routes/map/schedule-editor";
import { SeatsControl } from "@/features/routes/map/seats-control";
import { StopList } from "@/features/routes/map/stop-list";
import {
  createDailyRoute,
  getDailyRoute,
  listDailyRoutes,
  updateDailyRoute,
} from "@/features/routes/routes-api";
import {
  cityIdNearPlace,
  mergeAutoStops,
  placeFromCatalogCoords,
  suggestCorridorStops,
  suggestionsToDraftStops,
  type CorridorSuggestion,
} from "@/features/routes/suggest-corridor-stops";
import {
  draftFromRoute,
  emptyDraft,
  useRouteDraft,
} from "@/features/routes/use-route-draft";
import type { PlacePoint, StopKind } from "@/features/routes/types";
import { ApiError } from "@/services/api/client";

type PickMode = "home" | "destination" | "pickup" | "dropoff" | null;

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
    addStop,
    updateStop,
    removeStop,
    moveStop,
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
  const [pickMode, setPickMode] = useState<PickMode>(null);
  const [panel, setPanel] = useState<"stops" | "schedule">("stops");
  const [sharedCityId, setSharedCityId] = useState<CityId | null>(null);
  const [suggestions, setSuggestions] = useState<CorridorSuggestion[]>([]);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [mapFailed, setMapFailed] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const mapsReady =
    Boolean(getGoogleMapsApiKey()) && !mapFailed && showMap;

  useEffect(() => {
    const w = window as Window & { gm_authFailure?: () => void };
    const previous = w.gm_authFailure;
    w.gm_authFailure = () => {
      setMapFailed(true);
      setShowMap(false);
      previous?.();
    };
    return () => {
      w.gm_authFailure = previous;
    };
  }, []);

  const applyCorridor = useCallback(
    (home: PlacePoint, destination: PlacePoint) => {
      const next = suggestCorridorStops(home, destination, {
        min: 6,
        max: 10,
      });
      setSuggestions(next);
      const ids = new Set(next.map((s) => s.id));
      setCheckedIds(ids);
      const autoStops = suggestionsToDraftStops(next, ids);
      const from = home.address.split(",")[0] ?? "Home";
      const to = destination.address.split(",")[0] ?? "Destination";
      const city = cityIdNearPlace(home) ?? cityIdNearPlace(destination);
      if (city) setSharedCityId(city);
      setDraft((d) => ({
        ...d,
        home,
        destination,
        stops: mergeAutoStops([], autoStops),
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

  const syncCheckedStops = useCallback(
    (nextChecked: Set<string>, nextSuggestions: CorridorSuggestion[]) => {
      setCheckedIds(nextChecked);
      const autoStops = suggestionsToDraftStops(nextSuggestions, nextChecked);
      setDraft((d) => ({
        ...d,
        stops: mergeAutoStops(d.stops, autoStops),
      }));
    },
    [setDraft],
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
          if (!cancelled) setDraft(emptyDraft(hints));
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
      if (!pickMode) return;
      const place = placeFromCatalogCoords(lat, lng);
      if (pickMode === "home") onHome(place);
      else if (pickMode === "destination") onDestination(place);
      else addStop(pickMode, place);
      setPickMode(null);
    },
    [pickMode, onHome, onDestination, addStop],
  );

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

  const checkedCount = useMemo(
    () => suggestions.filter((s) => checkedIds.has(s.id)).length,
    [suggestions, checkedIds],
  );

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
    <div className="relative flex h-svh flex-col overflow-hidden bg-[var(--color-bg)]">
      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Link
          href={routes.driverDashboard}
          className="flex size-11 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-bg)_88%,transparent)] text-[var(--color-fg)] shadow-sm backdrop-blur"
          aria-label="Back to dashboard"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <div className="rounded-full bg-[color-mix(in_srgb,var(--color-bg)_88%,transparent)] px-3 py-2 text-[12px] font-medium text-[var(--color-fg)] shadow-sm backdrop-blur">
          {formatDistance(draft.distanceMeters) ??
            (checkedCount ? `${checkedCount} stops` : "Route")}
          {draft.durationInTrafficSeconds || draft.durationSeconds
            ? ` · ${formatDuration(draft.durationInTrafficSeconds ?? draft.durationSeconds)}`
            : ""}
        </div>
        <span className="size-11" />
      </header>

      <div className="relative min-h-0 flex-1">
        {mapsReady ? (
          <div className="h-full w-full">
            <RouteMap
              draft={draft}
              onGeometry={setRouteGeometry}
              pickMode={pickMode}
              onMapPick={onMapPick}
              editable
              showTraffic={false}
              onHomeMove={(place) => onHome(place)}
              onDestinationMove={(place) => onDestination(place)}
              onStopMove={(clientId, place) =>
                updateStop(clientId, {
                  lat: place.lat,
                  lng: place.lng,
                  address: place.address,
                })
              }
            />
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center bg-[color-mix(in_srgb,var(--color-brand)_6%,var(--color-bg))] px-8 text-center">
            <p className="font-[family-name:var(--font-display)] text-[1.35rem] font-semibold text-[var(--color-fg)]">
              {draft.home && draft.destination
                ? `${draft.home.address.split(",")[0]} → ${draft.destination.address.split(",")[0]}`
                : "Build your daily drive"}
            </p>
            <p className="mt-2 max-w-[34ch] text-[14px] text-[var(--color-fg-muted)]">
              Pick area, then exact point (Gate 6, Chase Up…). Corridor stops
              appear between your ends — add more if you also stop elsewhere.
            </p>
            {sharedCityId && getCity(sharedCityId) ? (
              <p className="mt-3 text-[13px] font-medium text-[var(--color-brand)]">
                City · {getCity(sharedCityId)!.name}
              </p>
            ) : null}
            {getGoogleMapsApiKey() && !mapFailed ? (
              <button
                type="button"
                onClick={() => setShowMap(true)}
                className="mt-5 text-[13px] font-medium text-[var(--color-brand)]"
              >
                Show map preview
              </button>
            ) : null}
            {mapFailed ? (
              <p className="mt-4 text-[12px] text-[var(--color-fg-muted)]">
                Google Map couldn’t load (billing/API key). Saving still works.
              </p>
            ) : null}
          </div>
        )}

        {pickMode && mapsReady ? (
          <div className="absolute inset-x-0 top-16 z-10 flex justify-center px-4">
            <p className="rounded-full bg-[var(--color-brand)] px-4 py-2 text-[13px] font-medium text-[var(--color-on-brand)] shadow">
              Tap the map to set{" "}
              {pickMode === "home"
                ? "home"
                : pickMode === "destination"
                  ? "destination"
                  : pickMode === "pickup"
                    ? "pickup"
                    : "drop-off"}
            </p>
          </div>
        ) : null}
      </div>

      <section className="z-20 flex max-h-[62vh] flex-col rounded-t-[28px] border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[var(--color-bg)] pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-12px_40px_-20px_color-mix(in_srgb,var(--color-fg)_40%,transparent)]">
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-[color-mix(in_srgb,var(--color-fg)_14%,transparent)]" />

        <div className="flex items-center gap-2 px-4 pt-3">
          {(
            [
              ["stops", "Stops"],
              ["schedule", "Schedule"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPanel(id)}
              className={[
                "min-h-10 rounded-full px-4 text-[13px] font-semibold transition",
                panel === id
                  ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                  : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg)]",
              ].join(" ")}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-3 min-h-0 flex-1 overflow-y-auto px-4 pb-3">
          {panel === "stops" ? (
            <div className="flex flex-col gap-4">
              <input
                type="text"
                value={draft.name}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, name: e.target.value }))
                }
                placeholder="Route name (optional)"
                className="h-12 w-full rounded-[16px] bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-4 text-[15px] outline-none focus:shadow-[0_0_0_1.5px_var(--color-brand)]"
              />

              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    [
                      "fixed",
                      "Fixed schedule",
                      "Daily office / uni commute",
                    ],
                    [
                      "custom",
                      "Custom route",
                      "School drop, errand, one path",
                    ],
                  ] as const
                ).map(([id, label, hint]) => {
                  const selected = draft.routeKind === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setRouteKind(id)}
                      className={[
                        "min-h-14 rounded-[16px] px-3 py-2.5 text-left transition",
                        selected
                          ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                          : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg)]",
                      ].join(" ")}
                    >
                      <p className="text-[13px] font-semibold">{label}</p>
                      <p
                        className={[
                          "mt-0.5 text-[11px] leading-snug",
                          selected
                            ? "opacity-80"
                            : "text-[var(--color-fg-muted)]",
                        ].join(" ")}
                      >
                        {hint}
                      </p>
                    </button>
                  );
                })}
              </div>
              <p className="text-[12px] leading-relaxed text-[var(--color-fg-muted)]">
                {draft.routeKind === "custom"
                  ? "Add every stop (e.g. Caltex Chowk → Phase 2 → school). People near those stops can join. Price is agreed in chat."
                  : "Regular corridor. Matching uses your days + stops. Price is agreed with riders in chat — no platform fare."}
              </p>

              <AreaLocationPicker
                id="home-area"
                label="Start · area, then exact leave point"
                enableCurrentLocation
                enableLandmark
                landmarkPlaceholder="Where you leave · e.g. Gate 6, house street…"
                sharedCityId={sharedCityId}
                initialCityId={sharedCityId}
                onSharedCityChange={setSharedCityId}
                selectedLabel={draft.home?.address ?? null}
                onPlace={onHome}
              />
              <AreaLocationPicker
                id="dest-area"
                label="End · area, then exact arrive point"
                enableCurrentLocation
                enableLandmark
                landmarkPlaceholder="Where you arrive · e.g. Chase Up, office gate…"
                sharedCityId={sharedCityId}
                initialCityId={sharedCityId}
                onSharedCityChange={setSharedCityId}
                selectedLabel={draft.destination?.address ?? null}
                onPlace={onDestination}
              />

              <CorridorStopsPicker
                suggestions={suggestions}
                checkedIds={checkedIds}
                onToggle={(id) => {
                  const next = new Set(checkedIds);
                  if (next.has(id)) next.delete(id);
                  else next.add(id);
                  syncCheckedStops(next, suggestions);
                }}
                onSelectAll={() => {
                  const next = new Set(suggestions.map((s) => s.id));
                  syncCheckedStops(next, suggestions);
                }}
                onClearAll={() => {
                  syncCheckedStops(new Set(), suggestions);
                }}
              />

              {mapsReady ? (
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["home", "Home"],
                      ["destination", "Destination"],
                      ["pickup", "Pickup"],
                      ["dropoff", "Drop-off"],
                    ] as Array<[Exclude<PickMode, null>, string]>
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        setPickMode((current) =>
                          current === mode ? null : mode,
                        )
                      }
                      className={[
                        "inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition",
                        pickMode === mode
                          ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                          : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg)]",
                      ].join(" ")}
                    >
                      <MapPinPlus className="size-3.5" />
                      {label}
                    </button>
                  ))}
                </div>
              ) : null}

              <StopList
                home={draft.home}
                destination={draft.destination}
                stops={draft.stops}
                onUpdateHome={(patch) =>
                  setHome(draft.home ? { ...draft.home, ...patch } : null)
                }
                onUpdateDestination={(patch) =>
                  setDestination(
                    draft.destination
                      ? { ...draft.destination, ...patch }
                      : null,
                  )
                }
                onUpdateStop={updateStop}
                onRemoveStop={(clientId) => {
                  removeStop(clientId);
                  if (clientId.startsWith("auto-")) {
                    const next = new Set(checkedIds);
                    next.delete(clientId);
                    setCheckedIds(next);
                  }
                }}
                onMoveStop={moveStop}
              />

              <ManualAreaStop
                cityId={sharedCityId}
                onAdd={(kind, place) => addStop(kind, place)}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <p className="text-[13px] text-[var(--color-fg-muted)]">
                {draft.routeKind === "custom"
                  ? "Which days this custom path runs (school mornings, etc.)."
                  : "Fixed commute days for this corridor."}
              </p>
              <ScheduleEditor
                mode={draft.scheduleMode}
                days={draft.scheduleDays}
                onMode={setScheduleMode}
                onToggleDay={toggleDay}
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
            <p className="mt-3 text-[13px] text-[var(--color-danger)]" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        <div className="border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-4 pt-3">
          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={!canSave || saving}
            onClick={() => void onSave()}
          >
            {saving
              ? "Saving…"
              : checkedCount
                ? `Save ${draft.routeKind === "custom" ? "custom" : "fixed"} route · ${checkedCount} stops`
                : draft.routeKind === "custom"
                  ? "Save custom route"
                  : "Save fixed schedule"}
          </Button>
        </div>
      </section>
    </div>
  );
}

function ManualAreaStop({
  cityId,
  onAdd,
}: {
  cityId: CityId | null;
  onAdd: (kind: StopKind, place: PlacePoint) => void;
}) {
  const [kind, setKind] = useState<StopKind>("pickup");
  return (
    <div className="rounded-[18px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] p-3">
      <p className="mb-2 text-[13px] font-semibold text-[var(--color-fg)]">
        I also stop here
      </p>
      <p className="mb-3 text-[12px] text-[var(--color-fg-muted)]">
        Add any extra point on your path — riders can request seats near it.
      </p>
      <div className="mb-2 flex gap-2">
        {(
          [
            ["pickup", "Add pickup"],
            ["dropoff", "Add drop-off"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setKind(id)}
            className={[
              "min-h-10 rounded-full px-3 text-[12px] font-semibold",
              kind === id
                ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]",
            ].join(" ")}
          >
            {label}
          </button>
        ))}
      </div>
      <AreaLocationPicker
        id={`manual-${kind}`}
        label={`Extra ${kind === "pickup" ? "pickup" : "drop-off"} · area + exact point`}
        enableLandmark
        landmarkPlaceholder="Exact stop · e.g. petrol pump, signal, school…"
        sharedCityId={cityId}
        initialCityId={cityId}
        onPlace={(place) => onAdd(kind, place)}
      />
    </div>
  );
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
        <p className="text-[15px] text-[var(--color-fg-muted)]">Just a moment…</p>
      </div>
    );
  }

  return <>{children}</>;
}

export function RoutePlannerPage({ routeId }: { routeId?: string }) {
  return (
    <AuthGate expectStep="ready">
      <DriverRoutesGate>
        {/* No Places library — billing/legacy Places breaks this page. */}
        <GoogleMapsProvider libraries={["geometry"]}>
          <PlannerInner routeId={routeId} />
        </GoogleMapsProvider>
      </DriverRoutesGate>
    </AuthGate>
  );
}
