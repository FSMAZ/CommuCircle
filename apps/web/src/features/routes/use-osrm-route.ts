"use client";

import { useEffect, useRef } from "react";

import { calculateDrivingRoute } from "@/features/routes/routing-api";
import { buildWaypoints, stopsFingerprint } from "@/features/routes/route-waypoints";
import type { RouteDraft } from "@/features/routes/types";

export type RouteGeometryPatch = {
  encodedPolyline: string | null;
  distanceMeters: number | null;
  durationSeconds: number | null;
  provider?: "osrm" | "fallback";
};

export type RouteRoutingState = {
  loading: boolean;
  provider: "osrm" | "fallback" | null;
};

export function useOsrmRoute(
  draft: RouteDraft,
  onGeometry: (patch: RouteGeometryPatch) => void,
  onRoutingState?: (state: RouteRoutingState) => void,
) {
  const requestId = useRef(0);
  const lastGood = useRef<RouteGeometryPatch | null>(
    draft.encodedPolyline
      ? {
          encodedPolyline: draft.encodedPolyline,
          distanceMeters: draft.distanceMeters,
          durationSeconds: draft.durationSeconds,
        }
      : null,
  );

  // Keep the latest draft + callbacks in refs so the routing effect only
  // re-runs when the *geometry inputs* (waypoints) actually change — not on
  // every render. This is what stops the map from reloading every ~second.
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const onGeometryRef = useRef(onGeometry);
  onGeometryRef.current = onGeometry;
  const onRoutingStateRef = useRef(onRoutingState);
  onRoutingStateRef.current = onRoutingState;

  const homeKey = draft.home
    ? `${draft.home.lat},${draft.home.lng}`
    : "";
  const destinationKey = draft.destination
    ? `${draft.destination.lat},${draft.destination.lng}`
    : "";
  const stopKey = stopsFingerprint(draft);

  useEffect(() => {
    const waypoints = buildWaypoints(draftRef.current);
    if (!waypoints) {
      requestId.current += 1;
      lastGood.current = null;
      onGeometryRef.current({
        encodedPolyline: null,
        distanceMeters: null,
        durationSeconds: null,
        provider: "fallback",
      });
      onRoutingStateRef.current?.({ loading: false, provider: null });
      return;
    }

    const current = ++requestId.current;
    onRoutingStateRef.current?.({ loading: true, provider: null });
    const timer = window.setTimeout(() => {
      void calculateDrivingRoute(waypoints)
        .then((result) => {
          if (current !== requestId.current) return;
          if (result.provider === "osrm" && result.encodedPolyline) {
            const patch: RouteGeometryPatch = {
              encodedPolyline: result.encodedPolyline,
              distanceMeters: result.distanceMeters ?? null,
              durationSeconds: result.durationSeconds ?? null,
              provider: "osrm",
            };
            lastGood.current = patch;
            onGeometryRef.current(patch);
            onRoutingStateRef.current?.({ loading: false, provider: "osrm" });
            return;
          }
          onGeometryRef.current({
            encodedPolyline: lastGood.current?.encodedPolyline ?? null,
            distanceMeters: result.distanceMeters ?? null,
            durationSeconds: result.durationSeconds ?? null,
            provider: "fallback",
          });
          onRoutingStateRef.current?.({ loading: false, provider: "fallback" });
        })
        .catch(() => {
          if (current !== requestId.current) return;
          if (lastGood.current) onGeometryRef.current(lastGood.current);
          onRoutingStateRef.current?.({ loading: false, provider: null });
        });
    }, 280);

    return () => {
      window.clearTimeout(timer);
    };
    // Only structural geometry changes should re-fetch. Callbacks + draft are
    // read from refs, so they intentionally stay out of the dependency list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [homeKey, destinationKey, stopKey]);
}
