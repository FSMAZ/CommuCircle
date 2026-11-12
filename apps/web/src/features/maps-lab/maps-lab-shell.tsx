"use client";

import { useRef } from "react";

import {
  getGoogleMapsApiKey,
  GoogleMapsProvider,
} from "@/features/routes/map/google-maps-provider";

import { DirectionsPanel } from "./directions-panel";
import { GoogleMapCanvas } from "./google-map-canvas";
import { MapCanvas } from "./map-canvas";
import { ToastViewport } from "./ui";

import "./maps-lab.css";

/** MapLibre + OpenFreeMap/Carto — no Google API key required. */
function MapsLabKeylessShell() {
  const shellRef = useRef<HTMLElement>(null);
  return (
    <main
      ref={shellRef}
      className="maps-lab-root relative h-dvh w-full overflow-hidden"
    >
      <MapCanvas shellRef={shellRef} />
      <DirectionsPanel />
      <ToastViewport />
    </main>
  );
}

function MapsLabGoogleShell() {
  const shellRef = useRef<HTMLElement>(null);
  return (
    <GoogleMapsProvider libraries={["places", "geometry"]}>
      <main
        ref={shellRef}
        className="maps-lab-root relative h-dvh w-full overflow-hidden"
      >
        <GoogleMapCanvas shellRef={shellRef} />
        <DirectionsPanel />
        <ToastViewport />
      </main>
    </GoogleMapsProvider>
  );
}

export function MapsLabShell() {
  const apiKey = getGoogleMapsApiKey();
  const engine = process.env.NEXT_PUBLIC_MAPS_LAB_ENGINE?.trim().toLowerCase();

  // Default: keyless MapLibre. Google only when explicitly requested + key present.
  if (engine === "google" && apiKey) {
    return <MapsLabGoogleShell />;
  }

  return <MapsLabKeylessShell />;
}
