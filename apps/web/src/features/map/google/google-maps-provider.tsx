"use client";

import { APIProvider } from "@vis.gl/react-google-maps";
import type { ReactNode } from "react";

import { getPublicEnv } from "@/lib/env";

export function getGoogleMapsApiKey() {
  return getPublicEnv().NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ?? "";
}

type MapsLibrary = "places" | "geometry" | "marker";

/**
 * No extra libraries by default: polylines use `features/map/polyline.ts`
 * (no `geometry`), and Places autocomplete is not used (billing).
 */
const NO_LIBRARIES: MapsLibrary[] = [];

export function GoogleMapsProvider({
  children,
  libraries = NO_LIBRARIES,
}: {
  children: ReactNode;
  libraries?: MapsLibrary[];
}) {
  const apiKey = getGoogleMapsApiKey();
  if (!apiKey) return <>{children}</>;

  return (
    <APIProvider apiKey={apiKey} libraries={libraries}>
      {children}
    </APIProvider>
  );
}

export function MapsMissingState() {
  return (
    <div className="flex h-full min-h-[50vh] flex-col items-center justify-center bg-[color-mix(in_srgb,var(--color-fg)_4%,var(--color-bg))] px-8 text-center">
      <p className="font-[family-name:var(--font-display)] text-[1.35rem] font-semibold tracking-[-0.02em] text-[var(--color-fg)]">
        Configure Google Maps
      </p>
      <p className="mt-3 max-w-[28ch] text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
        Add{" "}
        <code className="rounded bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-1.5 py-0.5 text-[12px]">
          NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
        </code>{" "}
        and enable Maps JavaScript API. For search boxes, also enable Places API
        (Legacy) or Places API (New) on the same Google Cloud project.
      </p>
    </div>
  );
}
