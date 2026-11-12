"use client";

import { APIProvider } from "@vis.gl/react-google-maps";
import type { ReactNode } from "react";

import { getPublicEnv } from "@/lib/env";

export function getGoogleMapsApiKey() {
  return getPublicEnv().NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ?? "";
}

type MapsLibrary = "places" | "geometry" | "marker";

export function GoogleMapsProvider({
  children,
  /** Discovery should omit `places` — legacy Places Autocomplete needs billing. */
  libraries = ["places", "geometry"],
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

export function isGoogleMapsConfigured(): boolean {
  return getGoogleMapsApiKey().length > 0;
}

export function MapsMissingState() {
  return (
    <div className="flex h-full min-h-[50vh] flex-col items-center justify-center bg-[color-mix(in_srgb,var(--color-fg)_4%,var(--color-bg))] px-8 text-center">
      <p className="font-[family-name:var(--font-display)] text-[1.35rem] font-semibold tracking-[-0.02em] text-[var(--color-fg)]">
        Google Maps optional
      </p>
      <p className="mt-3 max-w-[36ch] text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
        Dashboard & route maps use Leaflet (no API key). For Google Maps JS,
        set{" "}
        <code className="rounded bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-1.5 py-0.5 text-[12px]">
          NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
        </code>{" "}
        and enable Maps JavaScript + Places APIs. Add HTTP referrers for{" "}
        <code className="text-[12px]">localhost:3000/*</code> and your LAN IP
        (e.g. <code className="text-[12px]">192.168.x.x:3000/*</code>).
      </p>
    </div>
  );
}
