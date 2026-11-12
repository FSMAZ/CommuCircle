"use client";

import { useEffect, type ReactNode } from "react";

import {
  getGoogleMapsApiKey,
  GoogleMapsProvider,
} from "@/features/map/google/google-maps-provider";
import type { MapProviderId } from "@/features/map/types";
import { getPublicEnv } from "@/lib/env";

/**
 * The renderer in use, from `NEXT_PUBLIC_MAP_PROVIDER` (inlined at build).
 * `google` remains the default and the rollback path.
 */
export function resolveMapProvider(): MapProviderId {
  const raw = getPublicEnv().NEXT_PUBLIC_MAP_PROVIDER.trim().toLowerCase();
  return raw === "google" ? "google" : "maplibre";
}

/**
 * True when the active provider is configured to render an interactive map.
 * Config-only (no browser probing) so server and client render the same.
 * Runtime failures (no WebGL, bad key, style errors) arrive via
 * {@link useMapFailure}.
 */
export function isMapAvailable(): boolean {
  switch (resolveMapProvider()) {
    case "maplibre":
      // No API key needed; empty style URL uses the OpenFreeMap default.
      return true;
    case "google":
      return Boolean(getGoogleMapsApiKey());
    default:
      return false;
  }
}

/** Wraps a subtree with whatever context the active map provider needs. */
export function MapProvider({ children }: { children: ReactNode }) {
  switch (resolveMapProvider()) {
    case "google":
      return <GoogleMapsProvider>{children}</GoogleMapsProvider>;
    default:
      // MapLibre needs no app-level context; each map loads lazily.
      return <>{children}</>;
  }
}

// ── Provider-neutral runtime failure signal ─────────────────────────────

type FailureListener = (reason: string) => void;
const failureListeners = new Set<FailureListener>();

/** Called by map implementations when the map cannot render. */
export function reportMapFailure(reason: string) {
  if (process.env.NODE_ENV !== "production") {
    console.warn(`[map] ${resolveMapProvider()} failed: ${reason}`);
  }
  failureListeners.forEach((listener) => listener(reason));
}

/**
 * Subscribe to map failures from whichever provider is active.
 * Google auth/billing failures arrive through Google's `gm_authFailure` hook.
 */
export function useMapFailure(onFailure: FailureListener) {
  useEffect(() => {
    failureListeners.add(onFailure);

    let restoreGoogleHook: (() => void) | undefined;
    if (resolveMapProvider() === "google") {
      const w = window as Window & { gm_authFailure?: () => void };
      const previous = w.gm_authFailure;
      w.gm_authFailure = () => {
        reportMapFailure("Google Maps authentication failed");
        previous?.();
      };
      restoreGoogleHook = () => {
        w.gm_authFailure = previous;
      };
    }

    return () => {
      failureListeners.delete(onFailure);
      restoreGoogleHook?.();
    };
  }, [onFailure]);
}
