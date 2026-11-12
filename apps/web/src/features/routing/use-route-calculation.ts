"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  DebouncedAction,
  SearchGeneration,
} from "@/features/places/location-search-logic";
import type { RouteDraft } from "@/features/routes/types";
import { calculateRoute } from "@/features/routing/routing-api";
import { routePillText, routePointsKey, type RoutePillPhase } from "@/features/routing/routing-logic";

const DEBOUNCE_MS = 400;

type GeometryPatch = {
  encodedPolyline?: string | null;
  distanceMeters?: number | null;
  durationSeconds?: number | null;
  durationInTrafficSeconds?: number | null;
  routeApproximate?: boolean;
};

/**
 * Asks the API for a road route when home and destination coordinates
 * settle. Address typing does not refetch. A failed request leaves the
 * last line on the map and only changes the label.
 */
export function useRouteCalculation(
  draft: RouteDraft,
  setRouteGeometry: (patch: GeometryPatch) => void,
) {
  const points = useMemo(() => {
    if (!draft.home || !draft.destination) return [];
    return [
      { lat: draft.home.lat, lng: draft.home.lng },
      ...draft.stops.map((stop) => ({ lat: stop.lat, lng: stop.lng })),
      { lat: draft.destination.lat, lng: draft.destination.lng },
    ];
  }, [draft.home, draft.destination, draft.stops]);

  const key = routePointsKey(points);
  const pointsRef = useRef(points);
  pointsRef.current = points;
  const hadRoute = useRef(false);
  const seenPoints = useRef(false);
  const [phase, setPhase] = useState<RoutePillPhase>("idle");
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    const current = pointsRef.current;
    if (current.length < 2) {
      if (!seenPoints.current) return;
      hadRoute.current = false;
      seenPoints.current = false;
      setPhase("idle");
      setLabel(null);
      setRouteGeometry({
        encodedPolyline: null,
        distanceMeters: null,
        durationSeconds: null,
        durationInTrafficSeconds: null,
        routeApproximate: false,
      });
      return;
    }

    seenPoints.current = true;
    const generation = new SearchGeneration();
    const timer = new DebouncedAction(DEBOUNCE_MS);
    const signal = generation.next();
    timer.schedule(() => {
      setPhase("loading");
      setLabel(
        routePillText({
          phase: "loading",
          hadRoute: hadRoute.current,
          distanceKm: null,
          durationMinutes: null,
        }),
      );
      void calculateRoute(current, signal)
        .then((result) => {
          if (signal.aborted) return;
          hadRoute.current = result.status === "ok";
          const nextPhase: RoutePillPhase = result.status;
          setPhase(nextPhase);
          setLabel(
            routePillText({
              phase: nextPhase,
              hadRoute: false,
              distanceKm: result.distanceKm,
              durationMinutes: result.durationMinutes,
            }),
          );
          setRouteGeometry({
            encodedPolyline: result.encodedPolyline,
            distanceMeters: result.distanceMeters,
            durationSeconds: result.durationSeconds,
            durationInTrafficSeconds: null,
            routeApproximate: result.status !== "ok",
          });
        })
        .catch((err: unknown) => {
          if (signal.aborted || (err instanceof Error && err.name === "AbortError")) return;
          setPhase("error");
          setLabel(
            routePillText({
              phase: "error",
              hadRoute: hadRoute.current,
              distanceKm: null,
              durationMinutes: null,
            }),
          );
          if (!hadRoute.current) {
            setRouteGeometry({ routeApproximate: true });
          }
        });
    });

    return () => {
      timer.cancel();
      generation.next();
    };
  }, [key, setRouteGeometry]);

  return { phase, label };
}
