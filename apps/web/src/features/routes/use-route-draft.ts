"use client";

import { useCallback, useMemo, useState } from "react";

import type {
  DailyRoute,
  DraftStop,
  PlacePoint,
  PlannerHints,
  RouteDraft,
  RouteKind,
  ScheduleMode,
  StopKind,
  UpsertDailyRouteBody,
} from "@/features/routes/types";
import { WEEKDAYS, WEEKENDS } from "@/features/routes/types";

function newClientId() {
  return crypto.randomUUID();
}

export function emptyDraft(hints?: PlannerHints | null): RouteDraft {
  return {
    name: "",
    home: null,
    destination: null,
    stops: [],
    seatsAvailable: hints?.seatsAvailable ?? 2,
    routeKind: "fixed",
    scheduleMode: "weekdays",
    scheduleDays: [...WEEKDAYS],
    encodedPolyline: null,
    distanceMeters: null,
    durationSeconds: null,
  };
}

export function draftFromRoute(route: DailyRoute): RouteDraft {
  return {
    name: route.name ?? "",
    home: { ...route.home },
    destination: { ...route.destination },
    stops: route.stops
      .slice()
      .sort((a, b) => a.sequence - b.sequence)
      .map((s) => ({
        clientId: s.id,
        kind: s.kind,
        address: s.address,
        lat: s.lat,
        lng: s.lng,
        placeId: s.placeId,
        radiusMeters: s.radiusMeters,
        arrivalTime: s.arrivalTime,
        optional: s.optional,
      })),
    seatsAvailable: route.seatsAvailable,
    routeKind: route.routeKind ?? "fixed",
    scheduleMode: route.scheduleMode,
    scheduleDays: route.scheduleDays,
    encodedPolyline: route.encodedPolyline,
    distanceMeters: route.distanceMeters,
    durationSeconds: route.durationSeconds,
  };
}

export function useRouteDraft(initial?: RouteDraft) {
  const [draft, setDraft] = useState<RouteDraft>(initial ?? emptyDraft());

  const setHome = useCallback((home: PlacePoint | null) => {
    setDraft((d) => ({ ...d, home }));
  }, []);

  const setDestination = useCallback((destination: PlacePoint | null) => {
    setDraft((d) => ({ ...d, destination }));
  }, []);

  const addStop = useCallback((kind: StopKind, place: PlacePoint) => {
    setDraft((d) => {
      const stop: DraftStop = {
        clientId: newClientId(),
        kind,
        ...place,
        optional: kind === "dropoff",
      };
      const pickups = d.stops.filter((s) => s.kind === "pickup");
      const dropoffs = d.stops.filter((s) => s.kind === "dropoff");
      const stops =
        kind === "pickup"
          ? [...pickups, stop, ...dropoffs]
          : [...pickups, ...dropoffs, stop];
      return { ...d, stops };
    });
  }, []);

  const replaceStops = useCallback((stops: DraftStop[]) => {
    setDraft((d) => ({ ...d, stops }));
  }, []);

  const updateStop = useCallback(
    (clientId: string, patch: Partial<DraftStop>) => {
      setDraft((d) => ({
        ...d,
        stops: d.stops.map((s) =>
          s.clientId === clientId ? { ...s, ...patch } : s,
        ),
      }));
    },
    [],
  );

  const removeStop = useCallback((clientId: string) => {
    setDraft((d) => ({
      ...d,
      stops: d.stops.filter((s) => s.clientId !== clientId),
    }));
  }, []);

  const moveStop = useCallback((clientId: string, direction: -1 | 1) => {
    setDraft((d) => {
      const index = d.stops.findIndex((s) => s.clientId === clientId);
      if (index < 0) return d;
      const next = index + direction;
      if (next < 0 || next >= d.stops.length) return d;
      const a = d.stops[index]!;
      const b = d.stops[next]!;
      if (a.kind !== b.kind) return d;
      const stops = d.stops.slice();
      stops[index] = b;
      stops[next] = a;
      return { ...d, stops };
    });
  }, []);

  const setRouteKind = useCallback((routeKind: RouteKind) => {
    setDraft((d) => ({
      ...d,
      routeKind,
      // Custom purpose trips still need days, but default to weekdays.
      scheduleMode: routeKind === "custom" ? d.scheduleMode : d.scheduleMode,
    }));
  }, []);

  const setScheduleMode = useCallback((scheduleMode: ScheduleMode) => {
    setDraft((d) => {
      if (scheduleMode === "weekdays") {
        return { ...d, scheduleMode, scheduleDays: [...WEEKDAYS] };
      }
      if (scheduleMode === "weekends") {
        return { ...d, scheduleMode, scheduleDays: [...WEEKENDS] };
      }
      return { ...d, scheduleMode };
    });
  }, []);

  const toggleDay = useCallback((day: string) => {
    setDraft((d) => {
      const selected = d.scheduleDays.includes(day);
      const scheduleDays = selected
        ? d.scheduleDays.filter((x) => x !== day)
        : [...d.scheduleDays, day];
      return { ...d, scheduleMode: "custom", scheduleDays };
    });
  }, []);

  const setRouteGeometry = useCallback(
    (patch: {
      encodedPolyline: string | null;
      distanceMeters: number | null;
      durationSeconds: number | null;
      durationInTrafficSeconds?: number | null;
    }) => {
      setDraft((d) => ({ ...d, ...patch }));
    },
    [],
  );

  const canSave = useMemo(() => {
    return Boolean(
      draft.home &&
        draft.destination &&
        draft.seatsAvailable >= 1 &&
        draft.scheduleDays.length >= 1,
    );
  }, [draft]);

  const toPayload = useCallback((): UpsertDailyRouteBody | null => {
    if (!draft.home || !draft.destination) return null;
    return {
      name: draft.name.trim() || null,
      home: draft.home,
      destination: draft.destination,
      stops: draft.stops.map((s, sequence) => ({
        kind: s.kind,
        sequence,
        address: s.address,
        lat: s.lat,
        lng: s.lng,
        placeId: s.placeId,
        radiusMeters: s.radiusMeters,
        arrivalTime: s.arrivalTime,
        optional: s.optional,
      })),
      seatsAvailable: draft.seatsAvailable,
      routeKind: draft.routeKind,
      scheduleMode: draft.scheduleMode,
      scheduleDays: draft.scheduleDays,
      encodedPolyline: draft.encodedPolyline,
      distanceMeters: draft.distanceMeters,
      durationSeconds: draft.durationSeconds,
    };
  }, [draft]);

  return {
    draft,
    setDraft,
    setHome,
    setDestination,
    addStop,
    replaceStops,
    updateStop,
    removeStop,
    moveStop,
    setRouteKind,
    setScheduleMode,
    toggleDay,
    setRouteGeometry,
    canSave,
    toPayload,
  };
}
