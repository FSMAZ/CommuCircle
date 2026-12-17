"use client";

import { Button } from "@commucircle/ui";
import dynamic from "next/dynamic";
import { ArrowLeft, Check, Share2 } from "lucide-react";
import { useSheetDrag } from "@/components/app/use-sheet-drag";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  fetchOnboardingDraft,
  saveOnboardingDraft,
} from "@/features/onboarding/api";
import {
  buildCommutePrefsPatch,
  buildLocationStepPatch,
} from "@/features/onboarding/onboarding-payload";
import type {
  CommutePrefs,
  MemberSavedRoute,
  OnboardingDraft,
} from "@/features/onboarding/types";
import type { CityId } from "@/features/onboarding/pakistan-geo";
import { areaPeers, type AreaPeer } from "@/features/discovery/discovery-api";
import { RouteContactChat } from "@/features/dashboard/route-contact-chat";
import { reverseGeocodePlace } from "@/features/location/location-utils";
import {
  cityIdNearPlace,
  placeFromCatalogCoords,
  suggestCorridorStops,
  suggestionsToDraftStops,
  mergeAutoStops,
  type CorridorSuggestion,
} from "@/features/routes/suggest-corridor-stops";
import {
  RouteBuilderPanel,
  type MapPickTarget,
} from "@/features/routes/map/route-builder-panel";
import { RouteShareSheet } from "@/features/routes/map/route-share-sheet";
import {
  buildCommuCircleShareUrl,
  googleMapsDirectionsUrl,
  sharedRouteFromPlaces,
  sharedRouteSummary,
} from "@/features/routes/share-route-link";
import "@/features/routes/map/route-map.css";
import { stopsFingerprint } from "@/features/routes/route-waypoints";
import type {
  DraftStop,
  PlacePoint,
  RouteDraft,
  RouteKind,
} from "@/features/routes/types";
import { arrangeStopsAlongJourney } from "@/features/routes/route-draft-logic";
import { emptyDraft, useRouteDraft } from "@/features/routes/use-route-draft";
import {
  layerForViewport,
  type StopCluster,
  type ViewportBbox,
} from "@/features/geo/cluster-stops";
import { BoardingCatalog } from "@/features/geo/boarding-catalog";
import {
  useOsrmRoute,
  type RouteRoutingState,
} from "@/features/routes/use-osrm-route";
import {
  fetchWeeklySchedule,
  saveWeeklySchedule,
} from "@/features/schedule/weekly-schedule-api";
import { WeeklyScheduleEditor } from "@/features/schedule/weekly-schedule-editor";
import {
  defaultWeeklySchedule,
  type WeeklyDayEntry,
} from "@/features/schedule/weekly-schedule.types";
import { fetchCaptainSetup } from "@/features/captain-setup/captain-setup-api";
import { ApiError } from "@/services/api/client";
import { CaptainRouteFareEstimate } from "@/features/dashboard/captain-route-fare-estimate";
import { RouteCreateActions } from "@/features/dashboard/route-create-actions";
import {
  fetchBoardingPoints,
  loadKarachiBoardingCatalog,
} from "@/features/geo/boarding-points-api";
import {
  applyCorridorSliceToStops,
  corridorPointById,
  insertCorridorStop,
  matchPlaceToCorridorStop,
  resolveBoardingStopByAddress,
  type CorridorBoardingPoint,
} from "@/features/geo/corridor-boarding";
import type { PredefinedStopMarker } from "@/features/routes/map/leaflet-route-map";

const INITIAL_KARACHI_BOARDING = (() => {
  const indexed = new BoardingCatalog(loadKarachiBoardingCatalog().values());
  return { catalog: indexed, total: indexed.size };
})();

const MemberMaplibreMap = dynamic(
  () =>
    import("@/features/map/member-maplibre-map").then(
      (m) => m.MemberMaplibreMap,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[280px] items-center justify-center bg-[#f4f7f5] text-[14px] text-[var(--color-fg-muted)]">
        Loading map…
      </div>
    ),
  },
);

type PendingPick = {
  lat: number;
  lng: number;
  address: string;
  loading: boolean;
};

type MemberRouteContextValue = {
  ready: boolean;
  draft: RouteDraft;
  routingState: RouteRoutingState;
  sharedCityId: CityId | null;
  pickTarget: MapPickTarget | null;
  setPickTarget: (t: MapPickTarget | null) => void;
  pickTargetLabel: string;
  pendingPick: PendingPick | null;
  cancelMapPick: () => void;
  confirmMapPick: () => void;
  onMapPick: (point: { lat: number; lng: number }) => void;
  onHomeChange: (place: PlacePoint) => void;
  onDestinationChange: (place: PlacePoint) => void;
  onClearHome: () => void;
  onClearDestination: () => void;
  onStopChange: (clientId: string, place: PlacePoint) => void;
  onAddStop: () => void;
  onRemoveStop: (clientId: string) => void;
  onReorderStop: (from: number, to: number) => void;
  updateStop: (clientId: string, patch: Partial<DraftStop>) => void;
  saveRoute: () => Promise<boolean>;
  routeSaving: boolean;
  routeError: string | null;
  routeSaved: boolean;
  memberRoutes: MemberSavedRoute[];
  setRouteKind: (kind: RouteKind) => void;
  scheduleDays: WeeklyDayEntry[];
  setScheduleDays: (days: WeeklyDayEntry[]) => void;
  saveSchedule: () => Promise<void>;
  scheduleSaving: boolean;
  scheduleError: string | null;
  scheduleSaved: boolean;
  distanceLabel: string | null;
  durationLabel: string | null;
  pickModeForMap: "home" | "destination" | "pickup" | null;
  predefinedStops: Array<{
    id: string;
    lat: number;
    lng: number;
    label: string;
    sublabel?: string;
  }>;
  onAddPredefinedStop: (id: string) => void;
  onViewportChange: (bbox: ViewportBbox) => void;
  stopClusters: StopCluster[];
  boardingTotal: number;
  /** Captain per-km rate from registration (for route charge preview). */
  captainPerKmChargePkr: number | null;
  captainSeatsAvailable: number;
};

const MemberRouteContext = createContext<MemberRouteContextValue | null>(null);

function useMemberRoute() {
  const ctx = useContext(MemberRouteContext);
  if (!ctx) throw new Error("MemberRouteProvider required");
  return ctx;
}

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
  return m ? `${h}h ${m}m` : `${h}h`;
}

function placeFromDraft(
  area: string | null | undefined,
  lat?: number | null,
  lng?: number | null,
): PlacePoint | null {
  if (
    typeof lat === "number" &&
    typeof lng === "number" &&
    area &&
    area.trim()
  ) {
    return {
      address: area.trim(),
      lat,
      lng,
      placeId: null,
      radiusMeters: 250,
      arrivalTime: null,
    };
  }
  return null;
}

function draftFromOnboarding(data: OnboardingDraft): RouteDraft {
  const base = emptyDraft();
  const home = placeFromDraft(data.homeArea, data.homeLat, data.homeLng);
  const destination = placeFromDraft(data.workArea, data.workLat, data.workLng);
  const stopLabels = data.commutePrefs?.routeStops ?? [];
  const labels = stopLabels.map((label) => label.trim()).filter(Boolean);
  const stops: DraftStop[] = labels.map((address, index) => {
    const resolved = resolveBoardingStopByAddress(address);
    if (resolved) {
      return {
        clientId: resolved.id ?? crypto.randomUUID(),
        kind: "pickup" as const,
        address,
        lat: resolved.lat,
        lng: resolved.lng,
        placeId: resolved.id,
        radiusMeters: 250,
        arrivalTime: null,
        optional: false,
      };
    }
    let lat = 24.8607;
    let lng = 67.0011;
    if (home && destination && labels.length > 0) {
      const t = (index + 1) / (labels.length + 1);
      lat = home.lat + (destination.lat - home.lat) * t;
      lng = home.lng + (destination.lng - home.lng) * t;
    } else if (home) {
      lat = home.lat;
      lng = home.lng;
    }
    return {
      clientId: crypto.randomUUID(),
      kind: "pickup" as const,
      address,
      lat,
      lng,
      placeId: null,
      radiusMeters: 250,
      arrivalTime: null,
      optional: false,
    };
  });

  let finalStops = stops;
  if (home && destination && !stops.length) {
    const start = matchPlaceToCorridorStop(home, home.placeId);
    const end = matchPlaceToCorridorStop(destination, destination.placeId);
    if (start && end && start.corridorId === end.corridorId) {
      finalStops = applyCorridorSliceToStops([], start, end);
    }
  }

  return {
    ...base,
    home,
    destination,
    stops: finalStops,
  };
}

type MemberRouteProviderProps = {
  children: ReactNode;
  onLocationsSaved?: (input: {
    home: PlacePoint | null;
    work: PlacePoint | null;
  }) => void;
};

export function MemberRouteProvider({
  children,
  onLocationsSaved,
}: MemberRouteProviderProps) {
  const [ready, setReady] = useState(false);
  const [commutePrefs, setCommutePrefs] = useState<CommutePrefs | null>(null);
  const [pickTarget, setPickTarget] = useState<MapPickTarget | null>(null);
  const [pendingPick, setPendingPick] = useState<PendingPick | null>(null);
  const [sharedCityId, setSharedCityId] = useState<CityId | null>(null);
  const [suggestions, setSuggestions] = useState<CorridorSuggestion[]>([]);
  const [routingState, setRoutingState] = useState<RouteRoutingState>({
    loading: false,
    provider: null,
  });
  const [routeSaving, setRouteSaving] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [routeSaved, setRouteSaved] = useState(false);
  const [scheduleDays, setScheduleDays] = useState<WeeklyDayEntry[]>(
    defaultWeeklySchedule().days,
  );
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [scheduleSaved, setScheduleSaved] = useState(false);
  const [captainPerKmChargePkr, setCaptainPerKmChargePkr] = useState<
    number | null
  >(null);
  const [captainSeatsAvailable, setCaptainSeatsAvailable] = useState(1);
  const [boardingCatalog, setBoardingCatalog] = useState<BoardingCatalog>(
    () => INITIAL_KARACHI_BOARDING.catalog,
  );
  const [boardingTotal, setBoardingTotal] = useState(
    () => INITIAL_KARACHI_BOARDING.total,
  );
  const [visibleBoardingStops, setVisibleBoardingStops] = useState<
    PredefinedStopMarker[]
  >([]);

  const {
    draft,
    setDraft,
    setHome,
    setDestination,
    updateStop,
    removeStop,
    reorderStop,
    addEmptyStop,
    setRouteGeometry,
    setRouteKind,
  } = useRouteDraft(emptyDraft());

  const lastBbox = useRef<ViewportBbox | null>(null);
  const draftOccupiedRef = useRef(draft);
  draftOccupiedRef.current = draft;
  const [memberRoutes, setMemberRoutes] = useState<MemberSavedRoute[]>([]);
  const [stopClusters, setStopClusters] = useState<StopCluster[]>([]);

  useEffect(() => {
    void (async () => {
      try {
        const [draftRes, scheduleRes] = await Promise.all([
          fetchOnboardingDraft(),
          fetchWeeklySchedule().catch(() => null),
        ]);
        setCommutePrefs(draftRes.commutePrefs ?? null);
        setMemberRoutes(draftRes.commutePrefs?.memberRoutes ?? []);
        setDraft(draftFromOnboarding(draftRes));
        if (scheduleRes?.schedule?.days?.length) {
          setScheduleDays(scheduleRes.schedule.days);
        } else if (draftRes.commutePrefs?.weeklySchedule?.days?.length) {
          setScheduleDays(
            draftRes.commutePrefs.weeklySchedule.days as WeeklyDayEntry[],
          );
        }
        const home = placeFromDraft(
          draftRes.homeArea,
          draftRes.homeLat,
          draftRes.homeLng,
        );
        const dest = placeFromDraft(
          draftRes.workArea,
          draftRes.workLat,
          draftRes.workLng,
        );
        const city =
          (dest ? cityIdNearPlace(dest) : null) ??
          (home ? cityIdNearPlace(home) : null);
        if (city) setSharedCityId(city);
        if (home && dest) {
          setSuggestions(suggestCorridorStops(home, dest));
        }
        const captain = await fetchCaptainSetup().catch(() => null);
        const primary = captain?.vehicles[0];
        if (primary?.perKmChargePkr) {
          setCaptainPerKmChargePkr(primary.perKmChargePkr);
        }
        if (primary?.seatsAvailable) {
          setCaptainSeatsAvailable(primary.seatsAvailable);
        }
      } catch {
        /* keep defaults */
      } finally {
        setReady(true);
      }
    })();
  }, [setDraft]);

  const applyViewportLayer = useCallback(
    (bbox: ViewportBbox, catalog = boardingCatalog) => {
      lastBbox.current = bbox;
      if (!catalog.size) {
        setVisibleBoardingStops([]);
        setStopClusters([]);
        return;
      }
      const d = draftOccupiedRef.current;
      const occupied: Array<{ lat: number; lng: number }> = [];
      if (d.home) occupied.push(d.home);
      if (d.destination) occupied.push(d.destination);
      for (const s of d.stops) {
        if (s.address.trim()) occupied.push(s);
      }
      const layer = layerForViewport(catalog, bbox, occupied);
      setVisibleBoardingStops(layer.pins);
      setStopClusters(layer.clusters);
    },
    [boardingCatalog],
  );

  const onViewportChange = useCallback(
    (bbox: ViewportBbox) => {
      applyViewportLayer(bbox);
    },
    [applyViewportLayer],
  );

  useEffect(() => {
    const cityId = sharedCityId ?? "karachi";
    void fetchBoardingPoints({ cityId, limit: 1500 })
      .then((res) => {
        setBoardingTotal(res.total);
        const next = new BoardingCatalog(res.catalog.values());
        setBoardingCatalog(next);
        if (lastBbox.current) applyViewportLayer(lastBbox.current, next);
      })
      .catch(() => {
        if (cityId !== "karachi") {
          setBoardingTotal(0);
          setBoardingCatalog(new BoardingCatalog([]));
          return;
        }
        const next = new BoardingCatalog(loadKarachiBoardingCatalog().values());
        setBoardingTotal(next.size);
        setBoardingCatalog(next);
      });
  }, [sharedCityId]);

  useOsrmRoute(draft, setRouteGeometry, setRoutingState);

  const stopsLayoutKey = stopsFingerprint(draft);
  useEffect(() => {
    if (lastBbox.current) applyViewportLayer(lastBbox.current);
  }, [stopsLayoutKey, applyViewportLayer]);

  const applyCorridorBetweenEndpoints = useCallback(
    (home: PlacePoint, destination: PlacePoint) => {
      const start = matchPlaceToCorridorStop(home, home.placeId);
      const end = matchPlaceToCorridorStop(destination, destination.placeId);
      if (!start || !end || start.corridorId !== end.corridorId) return;
      if ((start.sequence ?? 0) === (end.sequence ?? 0)) return;
      setDraft((d) => ({
        ...d,
        stops: applyCorridorSliceToStops(d.stops, start, end),
      }));
    },
    [setDraft],
  );

  const onHome = useCallback(
    (place: PlacePoint) => {
      setHome(place);
      const city = cityIdNearPlace(place);
      if (city && !draft.destination) setSharedCityId(city);
      if (draft.destination) {
        setSuggestions(suggestCorridorStops(place, draft.destination));
        applyCorridorBetweenEndpoints(place, draft.destination);
      }
    },
    [applyCorridorBetweenEndpoints, draft.destination, setHome],
  );

  const onDestination = useCallback(
    (place: PlacePoint) => {
      setDestination(place);
      const city = cityIdNearPlace(place);
      if (city) setSharedCityId(city);
      if (draft.home) {
        setSuggestions(suggestCorridorStops(draft.home, place));
        applyCorridorBetweenEndpoints(draft.home, place);
      }
    },
    [applyCorridorBetweenEndpoints, draft.home, setDestination],
  );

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

  const confirmMapPick = useCallback(() => {
    if (!pendingPick || !pickTarget) return;
    const place: PlacePoint = {
      address: pendingPick.address,
      lat: pendingPick.lat,
      lng: pendingPick.lng,
      placeId: null,
      radiusMeters: 250,
      arrivalTime: null,
    };
    if (pickTarget.kind === "home") onHome(place);
    else if (pickTarget.kind === "destination") onDestination(place);
    else {
      const locked = draft.destination
        ? cityIdNearPlace(draft.destination)
        : null;
      const pinCity = cityIdNearPlace(place);
      if (locked && pinCity && pinCity !== locked) {
        setPendingPick({
          ...pendingPick,
          address:
            "That pin is outside this city. Pick a stop in the same city.",
          loading: false,
        });
        return;
      }
      updateStop(pickTarget.clientId, {
        address: place.address,
        lat: place.lat,
        lng: place.lng,
        placeId: place.placeId ?? null,
      });
    }
    setPickTarget(null);
    setPendingPick(null);
  }, [
    draft.destination,
    onDestination,
    onHome,
    pendingPick,
    pickTarget,
    updateStop,
  ]);

  const addPredefinedStop = useCallback(
    (id: string) => {
      const catalog = boardingCatalog.get(id) ?? corridorPointById(id);
      if (catalog) {
        const cp = catalog as CorridorBoardingPoint;
        setDraft((d) => {
          if (d.stops.some((s) => s.clientId === id)) return d;
          if (cp.corridorId) {
            return { ...d, stops: insertCorridorStop(d.stops, cp) };
          }
          return {
            ...d,
            stops: arrangeStopsAlongJourney(
              [
                ...d.stops,
                {
                  clientId: catalog.id,
                  kind: "pickup" as const,
                  address: `${catalog.name}, Karachi`,
                  lat: catalog.lat,
                  lng: catalog.lng,
                  placeId: catalog.id,
                  radiusMeters: 220,
                  arrivalTime: null,
                  optional: false,
                },
              ],
              { home: d.home, destination: d.destination },
            ),
          };
        });
        return;
      }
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
    },
    [boardingCatalog, setDraft, suggestions],
  );

  const saveRoute = useCallback(async () => {
    if (!draft.home || !draft.destination) {
      setRouteError("Set start and destination first.");
      return false;
    }
    setRouteSaving(true);
    setRouteError(null);
    setRouteSaved(false);
    try {
      const saved: MemberSavedRoute = {
        id: crypto.randomUUID(),
        kind: draft.routeKind === "custom" ? "custom" : "fixed",
        name:
          draft.name.trim() ||
          (draft.routeKind === "custom" ? "Custom route" : "Scheduled commute"),
        from: draft.home.address,
        to: draft.destination.address,
        home: {
          address: draft.home.address,
          lat: draft.home.lat,
          lng: draft.home.lng,
        },
        destination: {
          address: draft.destination.address,
          lat: draft.destination.lat,
          lng: draft.destination.lng,
        },
        stops: draft.stops
          .filter((s) => s.address.trim())
          .map((s) => ({
            address: s.address,
            lat: s.lat,
            lng: s.lng,
          })),
        encodedPolyline: draft.encodedPolyline,
        distanceMeters: draft.distanceMeters,
        durationSeconds: draft.durationSeconds,
        savedAt: new Date().toISOString(),
      };
      const nextRoutes = [saved, ...memberRoutes].slice(0, 24);
      const prefs = {
        ...buildCommutePrefsPatch(commutePrefs, {
          routeStops: draft.stops
            .filter((s) => s.address.trim())
            .map((s) => s.address.trim()),
          weeklySchedule: {
            version: 1,
            days: scheduleDays,
            completedAt: commutePrefs?.weeklySchedule?.completedAt ?? null,
          },
          monthWeeks: commutePrefs?.monthWeeks ?? [1, 2, 3, 4],
        }),
        memberRoutes: nextRoutes,
      };
      const patch = buildLocationStepPatch({
        homeArea: draft.home.address,
        workArea: draft.destination.address,
        homeLat: draft.home.lat,
        homeLng: draft.home.lng,
        workLat: draft.destination.lat,
        workLng: draft.destination.lng,
        commutePrefs: prefs,
      });
      const next = await saveOnboardingDraft(patch);
      setCommutePrefs(next.commutePrefs ?? null);
      setMemberRoutes(next.commutePrefs?.memberRoutes ?? nextRoutes);
      setRouteSaved(true);
      onLocationsSaved?.({
        home: draft.home,
        work: draft.destination,
      });
      return true;
    } catch (err) {
      setRouteError(
        err instanceof ApiError ? err.message : "Couldn’t save route.",
      );
      return false;
    } finally {
      setRouteSaving(false);
    }
  }, [commutePrefs, draft, memberRoutes, onLocationsSaved, scheduleDays]);

  const saveSchedule = useCallback(async () => {
    setScheduleSaving(true);
    setScheduleError(null);
    setScheduleSaved(false);
    try {
      await saveWeeklySchedule(scheduleDays);
      const prefs = buildCommutePrefsPatch(commutePrefs, {
        routeStops: draft.stops
          .filter((s) => s.address.trim())
          .map((s) => s.address.trim()),
        weeklySchedule: {
          version: 1,
          days: scheduleDays,
          completedAt: new Date().toISOString(),
        },
        monthWeeks: commutePrefs?.monthWeeks ?? [1, 2, 3, 4],
      });
      if (draft.home && draft.destination) {
        await saveOnboardingDraft(
          buildLocationStepPatch({
            homeArea: draft.home.address,
            workArea: draft.destination.address,
            homeLat: draft.home.lat,
            homeLng: draft.home.lng,
            workLat: draft.destination.lat,
            workLng: draft.destination.lng,
            commutePrefs: prefs,
          }),
        );
      } else {
        await saveOnboardingDraft({
          commutePrefs: prefs,
        });
      }
      setScheduleSaved(true);
    } catch (err) {
      setScheduleError(
        err instanceof ApiError ? err.message : "Couldn’t save schedule.",
      );
    } finally {
      setScheduleSaving(false);
    }
  }, [commutePrefs, draft, scheduleDays]);

  const pickTargetLabel =
    pickTarget?.kind === "home"
      ? "start"
      : pickTarget?.kind === "destination"
        ? "destination"
        : pickTarget?.kind === "stop"
          ? "stop"
          : "";

  const pickModeForMap = pickTarget
    ? pickTarget.kind === "home"
      ? "home"
      : pickTarget.kind === "destination"
        ? "destination"
        : "pickup"
    : null;

  const predefinedStops = visibleBoardingStops;

  const value: MemberRouteContextValue = {
    ready,
    draft,
    routingState,
    sharedCityId,
    pickTarget,
    setPickTarget,
    pickTargetLabel,
    pendingPick,
    cancelMapPick,
    confirmMapPick,
    onMapPick,
    onHomeChange: onHome,
    onDestinationChange: onDestination,
    onClearHome: () => {
      setHome(null);
      setSuggestions([]);
    },
    onClearDestination: () => {
      setDestination(null);
      setSuggestions([]);
    },
    onStopChange: (clientId, place) => {
      const locked = draft.destination
        ? cityIdNearPlace(draft.destination)
        : null;
      const pinCity = cityIdNearPlace(place);
      if (locked && pinCity && pinCity !== locked) return;
      updateStop(clientId, {
        address: place.address,
        lat: place.lat,
        lng: place.lng,
        placeId: place.placeId ?? null,
      });
    },
    onAddStop: addEmptyStop,
    onRemoveStop: removeStop,
    onReorderStop: reorderStop,
    updateStop,
    saveRoute,
    routeSaving,
    routeError,
    routeSaved,
    memberRoutes,
    setRouteKind,
    scheduleDays,
    setScheduleDays,
    saveSchedule,
    scheduleSaving,
    scheduleError,
    scheduleSaved,
    distanceLabel: formatDistance(draft.distanceMeters),
    durationLabel: formatDuration(draft.durationSeconds),
    pickModeForMap,
    predefinedStops,
    onAddPredefinedStop: addPredefinedStop,
    onViewportChange,
    stopClusters,
    boardingTotal,
    captainPerKmChargePkr,
    captainSeatsAvailable,
  };

  return (
    <MemberRouteContext.Provider value={value}>
      {children}
    </MemberRouteContext.Provider>
  );
}

/** MapLibre route map — free streets, hex zones, road line. */
export function MemberInteractiveMap({
  className = "",
  elevatePickBar = false,
}: {
  className?: string;
  /** Lift pick confirm card above mobile bottom nav (full-screen route mode). */
  elevatePickBar?: boolean;
}) {
  const ctx = useMemberRoute();
  const [areaPeople, setAreaPeople] = useState<AreaPeer[]>([]);
  const [contact, setContact] = useState<AreaPeer | null>(null);
  const home = ctx.draft.home;
  const destination = ctx.draft.destination;

  useEffect(() => {
    if (!ctx.ready || !home || !destination) {
      setAreaPeople([]);
      setContact(null);
      return;
    }
    let cancelled = false;
    void areaPeers({
      home: {
        address: home.address.trim().length >= 2 ? home.address : "Start",
        lat: home.lat,
        lng: home.lng,
      },
      destination: {
        address:
          destination.address.trim().length >= 2 ? destination.address : "End",
        lat: destination.lat,
        lng: destination.lng,
      },
    })
      .then((result) => {
        if (!cancelled) setAreaPeople(result.items);
      })
      .catch(() => {
        if (!cancelled) setAreaPeople([]);
      });
    return () => {
      cancelled = true;
    };
  }, [ctx.ready, home, destination]);

  if (!ctx.ready) {
    return (
      <div
        className={`flex h-full items-center justify-center bg-[#f4f7f5] text-[13px] text-[var(--color-fg-muted)] ${className}`}
      >
        Loading route map…
      </div>
    );
  }

  return (
    <div className={`relative h-full w-full ${className}`}>
      <MemberMaplibreMap
        draft={ctx.draft}
        pickMode={ctx.pickModeForMap}
        routeLoading={ctx.routingState.loading}
        routeProvider={ctx.routingState.provider}
        predefinedStops={ctx.predefinedStops}
        stopClusters={ctx.stopClusters}
        onAddPredefinedStop={ctx.onAddPredefinedStop}
        onViewportChange={ctx.onViewportChange}
        cityId={ctx.sharedCityId}
        areaPeople={areaPeople}
        onContactPerson={(person) => setContact(person)}
        pendingPick={
          ctx.pendingPick
            ? { lat: ctx.pendingPick.lat, lng: ctx.pendingPick.lng }
            : null
        }
        onMapPick={ctx.onMapPick}
        onHomeMove={ctx.onHomeChange}
        onDestinationMove={ctx.onDestinationChange}
        onStopMove={(clientId, place) =>
          ctx.updateStop(clientId, {
            lat: place.lat,
            lng: place.lng,
            address: place.address,
          })
        }
      />

      {contact && !ctx.pickTarget ? (
        <RouteContactChat
          routeId={contact.id}
          name={contact.name}
          origin={home}
          destination={destination}
          onClose={() => setContact(null)}
        />
      ) : null}

      {ctx.pickTarget && !ctx.pendingPick ? (
        <div className="absolute top-16 left-3 z-[40] max-w-[calc(100%-7.75rem)]">
          <div className="flex items-center gap-2 rounded-full bg-[var(--color-brand)] px-3 py-2 text-[12px] font-medium text-[var(--color-on-brand)] shadow-lg">
            <span className="truncate">
              Tap map to set {ctx.pickTargetLabel}
            </span>
            <button
              type="button"
              onClick={ctx.cancelMapPick}
              className="rounded-full bg-[color-mix(in_srgb,var(--color-on-brand)_20%,transparent)] px-2 py-0.5 text-[11px]"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {ctx.pendingPick ? (
        <div
          className={[
            "absolute inset-x-0 z-[500] flex justify-center px-3",
            elevatePickBar
              ? "bottom-[calc(4.25rem+env(safe-area-inset-bottom))] lg:bottom-3"
              : "bottom-3",
          ].join(" ")}
        >
          <div className="w-full max-w-sm rounded-[18px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[var(--color-bg)] p-3.5 shadow-xl">
            <p className="text-[10px] font-semibold tracking-[0.12em] text-[var(--color-brand)] uppercase">
              Selected location
            </p>
            <p className="mt-1.5 text-[13px] leading-snug text-[var(--color-fg)]">
              {ctx.pendingPick.loading
                ? "Snapping to road…"
                : ctx.pendingPick.address}
            </p>
            <div className="mt-3 flex gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="flex-1"
                onClick={ctx.cancelMapPick}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                className="flex-1"
                disabled={ctx.pendingPick.loading}
                onClick={ctx.confirmMapPick}
              >
                Use this
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function MemberRouteBuilderOverlay({
  onDone,
  onBack,
  initialKind = "fixed",
}: {
  onDone: () => void;
  onBack?: () => void;
  initialKind?: "fixed" | "custom";
}) {
  const {
    draft,
    sharedCityId,
    pickTarget,
    setPickTarget,
    pendingPick,
    onHomeChange,
    onDestinationChange,
    onClearHome,
    onClearDestination,
    onStopChange,
    onAddStop,
    onRemoveStop,
    onReorderStop,
    saveRoute,
    routeSaving,
    routeError,
    routeSaved,
    distanceLabel,
    durationLabel,
    routingState,
    setRouteKind,
    captainPerKmChargePkr,
    captainSeatsAvailable,
  } = useMemberRoute();

  const mapPickMode = Boolean(pickTarget || pendingPick);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [googleUrl, setGoogleUrl] = useState<string | null>(null);
  const sharedRoute = sharedRouteFromPlaces({
    start: draft.home,
    end: draft.destination,
    stops: draft.stops.filter((stop) => stop.address.trim()),
    polyline: draft.encodedPolyline,
  });
  const shareSummary = sharedRoute
    ? sharedRouteSummary(sharedRoute)
    : "CommuCircle route";

  const sheet = useSheetDrag();

  useEffect(() => {
    setRouteKind(initialKind);
    // Kind comes from the My routes button; apply once when the overlay opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 z-[40] flex items-end justify-center p-0 pb-[calc(4.25rem+env(safe-area-inset-bottom))] lg:items-start lg:justify-start lg:p-4 lg:pb-4">
      <div
        ref={sheet.sheetRef}
        className={[
          "pointer-events-auto flex w-full flex-col overflow-hidden border border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[color-mix(in_srgb,var(--color-bg)_98%,transparent)] shadow-[0_-8px_40px_rgba(2,40,24,0.16)] backdrop-blur-xl lg:max-w-[360px] lg:rounded-[20px] lg:shadow-[0_20px_50px_rgba(2,40,24,0.14)]",
          "rounded-t-[22px] lg:rounded-[20px]",
          mapPickMode
            ? "max-h-[128px] lg:max-h-[min(calc(100%-0.75rem),680px)]"
            : "max-h-[min(68vh,calc(100%-5rem))] lg:max-h-[min(calc(100%-0.75rem),680px)]",
        ].join(" ")}
        style={{
          paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))",
          ...sheet.sheetStyle,
        }}
      >
        {/* Grab bar: swipe down to see the map, swipe up to bring it back. */}
        <div
          {...sheet.handleProps}
          className="flex h-6 w-full shrink-0 cursor-grab touch-none items-center justify-center outline-none focus-visible:bg-[var(--color-bg-muted)] active:cursor-grabbing lg:hidden"
        >
          <span
            className={[
              "h-1.5 rounded-full transition-all duration-300",
              sheet.collapsed
                ? "w-14 bg-[var(--cc-color-3)]"
                : "w-10 bg-[color-mix(in_srgb,var(--color-fg)_22%,transparent)]",
            ].join(" ")}
          />
        </div>
        <div className="flex items-center gap-3 border-b border-[var(--color-border)] px-3 py-3">
          <button
            type="button"
            onClick={onBack ?? onDone}
            aria-label="Back"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--color-bg-muted)] text-[var(--cc-color-1)] transition-colors hover:bg-[color-mix(in_srgb,var(--cc-color-2)_25%,transparent)]"
          >
            <ArrowLeft className="size-4" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate font-[family-name:var(--font-display)] text-[16px] font-bold tracking-[-0.02em] text-[var(--cc-color-1)]">
              Route details
            </p>
            <p className="truncate text-[11.5px] text-[var(--color-fg-muted)]">
              {mapPickMode
                ? "Tap the map to set this point"
                : draft.home && draft.destination
                  ? `${draft.home.address.split(",")[0]} → ${draft.destination.address.split(",")[0]}`
                  : "Pinch the map to read the streets"}
            </p>
          </div>
        </div>
        <div
          className={[
            "flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain px-3 py-3",
            mapPickMode ? "hidden lg:flex" : "",
          ].join(" ")}
        >
          <div className="grid grid-cols-2 gap-1 rounded-full bg-[var(--color-bg-muted)] p-1">
            {(
              [
                ["fixed", "Every week"],
                ["custom", "One-off trip"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setRouteKind(id)}
                aria-pressed={draft.routeKind === id}
                className={[
                  "rounded-full py-2 text-[12.5px] font-semibold transition-all",
                  draft.routeKind === id
                    ? "bg-[var(--cc-color-1)] text-white shadow-[0_8px_18px_-10px_rgba(2,88,51,0.9)]"
                    : "text-[var(--color-fg-muted)] hover:text-[var(--cc-color-1)]",
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>
          <RouteBuilderPanel
            home={draft.home}
            destination={draft.destination}
            stops={draft.stops}
            sharedCityId={sharedCityId}
            pickTarget={pickTarget}
            distanceLabel={distanceLabel}
            durationLabel={durationLabel}
            followsRoads={routingState.provider !== "fallback"}
            onHomeChange={onHomeChange}
            onDestinationChange={onDestinationChange}
            onClearHome={onClearHome}
            onClearDestination={onClearDestination}
            onStopChange={onStopChange}
            onAddStop={onAddStop}
            onRemoveStop={onRemoveStop}
            onReorderStop={onReorderStop}
            onPickTarget={setPickTarget}
          />
          <CaptainRouteFareEstimate
            distanceMeters={draft.distanceMeters}
            perKmChargePkr={captainPerKmChargePkr}
            seatsAvailable={captainSeatsAvailable}
            durationLabel={durationLabel}
            origin={draft.home}
            destination={draft.destination}
          />
          {routeError ? (
            <p className="text-[12px] text-[var(--color-danger)]">
              {routeError}
            </p>
          ) : null}
          {routeSaved ? (
            <p className="text-[12.5px] font-medium text-[var(--cc-color-3)]">
              Route saved.
            </p>
          ) : null}
        </div>
        <div
          className={[
            "border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] p-3",
            mapPickMode ? "hidden lg:block" : "",
          ].join(" ")}
        >
          <button
            type="button"
            className="mb-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-[14px] font-semibold text-[var(--cc-color-1)] ring-1 ring-[var(--color-border-strong)] transition-colors hover:bg-[var(--color-bg-muted)] disabled:opacity-50"
            disabled={!draft.home || !draft.destination}
            onClick={() => {
              if (!sharedRoute) {
                setShareUrl(null);
                setGoogleUrl(null);
              } else {
                setShareUrl(
                  buildCommuCircleShareUrl(window.location.origin, sharedRoute),
                );
                setGoogleUrl(googleMapsDirectionsUrl(sharedRoute));
              }
              setShareOpen(true);
            }}
          >
            <Share2 className="size-4" />
            Share route
          </button>
          <button
            type="button"
            className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--cc-color-3)] text-[15px] font-semibold text-white shadow-[0_14px_30px_-16px_rgba(0,158,70,0.95)] transition-colors hover:bg-[var(--cc-color-1)] disabled:opacity-50"
            disabled={routeSaving || !draft.home || !draft.destination}
            onClick={() => {
              void saveRoute().then((ok) => {
                if (ok) onDone();
              });
            }}
          >
            {routeSaving ? null : (
              <Check className="size-4 transition-transform group-hover:scale-125" />
            )}
            {routeSaving ? "Saving…" : "Save route"}
          </button>
        </div>
      </div>
      <RouteShareSheet
        open={shareOpen}
        title="CommuCircle route"
        summary={shareSummary || "CommuCircle route"}
        url={shareUrl}
        googleUrl={googleUrl}
        onClose={() => setShareOpen(false)}
      />
    </div>
  );
}

export function MemberMyRoutesPanel({
  onBuild,
}: {
  onBuild: (kind: "fixed" | "custom") => void;
}) {
  const { memberRoutes, distanceLabel } = useMemberRoute();
  const scheduled = memberRoutes.filter((r) => r.kind === "fixed");
  const custom = memberRoutes.filter((r) => r.kind === "custom");
  const [shareRoute, setShareRoute] = useState<MemberSavedRoute | null>(null);
  const shared = shareRoute
    ? sharedRouteFromPlaces({
        start: shareRoute.home,
        end: shareRoute.destination,
        stops: shareRoute.stops,
        polyline: shareRoute.encodedPolyline,
      })
    : null;
  const shareUrl =
    shared && typeof window !== "undefined"
      ? buildCommuCircleShareUrl(window.location.origin, shared)
      : null;
  const googleUrl = shared ? googleMapsDirectionsUrl(shared) : null;

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <div className="min-w-0">
        <h2 className="font-[family-name:var(--font-display)] text-[1.45rem] font-extrabold tracking-[-0.02em] text-[var(--cc-color-1)]">
          My routes
        </h2>
        <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
          Scheduled commutes and one-off custom trips.
        </p>
      </div>
      <RouteCreateActions onBuild={onBuild} />
      <RouteGroup
        title="Scheduled"
        items={scheduled}
        empty="No weekly commute yet."
        onShare={setShareRoute}
      />
      <RouteGroup
        title="Custom"
        items={custom}
        empty="No custom trips yet."
        onShare={setShareRoute}
      />
      {distanceLabel ? (
        <p className="text-[12px] text-[var(--color-fg-muted)]">
          Current draft: {distanceLabel}
        </p>
      ) : null}
      <RouteShareSheet
        open={Boolean(shareRoute)}
        title="CommuCircle route"
        summary={shared ? sharedRouteSummary(shared) : "CommuCircle route"}
        url={shareUrl}
        googleUrl={googleUrl}
        onClose={() => setShareRoute(null)}
      />
    </div>
  );
}

function RouteGroup({
  title,
  items,
  empty,
  onShare,
}: {
  title: string;
  items: MemberSavedRoute[];
  empty: string;
  onShare: (route: MemberSavedRoute) => void;
}) {
  return (
    <section>
      <p className="mb-2 text-[12px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
        {title}
      </p>
      {items.length ? (
        <div className="flex flex-col gap-2">
          {items.map((r) => (
            <div
              key={r.id}
              className="rounded-[16px] bg-[var(--color-bg-elevated)] px-4 py-3 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]"
            >
              <p className="text-[12px] font-medium text-[var(--color-brand)]">
                {r.name}
              </p>
              <p className="mt-1 text-[14px] font-semibold">
                {r.from.split(",")[0]} → {r.to.split(",")[0]}
              </p>
              {r.stops.length ? (
                <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
                  {r.stops.length} stop{r.stops.length === 1 ? "" : "s"}
                </p>
              ) : null}
              <button
                type="button"
                onClick={() => onShare(r)}
                className="mt-2 text-[13px] font-semibold text-[var(--color-brand)]"
              >
                Share
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-[16px] border border-dashed border-[var(--color-border-strong)] px-4 py-3.5 text-[13.5px] text-[var(--color-fg-muted)]">
          {empty}
        </p>
      )}
    </section>
  );
}

export function MemberSchedulePanel({
  onBuildRoute,
}: {
  onBuildRoute?: (kind: "fixed" | "custom") => void;
}) {
  const {
    scheduleDays,
    setScheduleDays,
    saveSchedule,
    scheduleSaving,
    scheduleError,
    scheduleSaved,
  } = useMemberRoute();

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <div className="min-w-0">
        <h2 className="font-[family-name:var(--font-display)] text-[1.15rem] leading-tight font-extrabold text-[var(--cc-color-1)]">
          Weekly schedule
        </h2>
        <p className="mt-1 text-[11px] leading-relaxed text-[var(--color-fg-muted)]">
          Set one leave and return time for every day you travel, or open a
          single day if that day is different.
        </p>
      </div>

      {onBuildRoute ? (
        <RouteCreateActions onBuild={onBuildRoute} variant="compact" />
      ) : null}

      <WeeklyScheduleEditor
        variant="rail"
        days={scheduleDays}
        onChange={setScheduleDays}
        disabled={scheduleSaving}
      />

      {scheduleError ? (
        <p className="text-[12px] text-[var(--color-danger)]">
          {scheduleError}
        </p>
      ) : null}
      {scheduleSaved ? (
        <p className="text-[12px] text-[var(--color-brand)]">Schedule saved.</p>
      ) : null}

      <Button
        type="button"
        className="w-full"
        disabled={scheduleSaving}
        onClick={() => void saveSchedule()}
      >
        {scheduleSaving ? "Saving…" : "Save schedule"}
      </Button>
    </div>
  );
}
