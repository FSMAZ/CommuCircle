"use client";

import { LocateFixed, Minus, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";

import { useMaplibre } from "@/features/map/maplibre/maplibre-canvas";
import { PinMarker } from "@/features/map/maplibre/maplibre-layers";
import type { LatLng } from "@/features/map/types";

type MaplibreControlsProps = {
  onLocate?: (coords: LatLng) => void;
  className?: string;
};

/** Zoom ± and "current location" — same contract as the Google controls. */
export function MaplibreControls({
  onLocate,
  className = "absolute bottom-[calc(58vh+1rem)] right-3 z-20 md:bottom-28",
}: MaplibreControlsProps) {
  const ctx = useMaplibre();
  // One "You are here" marker, moved on each locate.
  const [you, setYou] = useState<LatLng | null>(null);

  function zoomBy(delta: number) {
    if (!ctx) return;
    if (delta > 0) ctx.map.zoomIn();
    else ctx.map.zoomOut();
  }

  function locateMe() {
    if (!navigator.geolocation || !ctx) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const latLng = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        ctx.map.easeTo({
          center: [latLng.lng, latLng.lat],
          // Google zoom 15 ≈ MapLibre 14.
          zoom: Math.max(ctx.map.getZoom(), 14),
        });
        setYou(latLng);
        onLocate?.(latLng);
      },
      () => {
        // silent fail: user denied or unavailable
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  return (
    <>
      {you ? (
        <PinMarker
          position={you}
          label=""
          title="You are here"
          color="#1D4ED8"
          scale={8}
          zIndex={20}
        />
      ) : null}
      <div className={`${className} flex flex-col gap-2`}>
        <ControlButton label="Zoom in" onClick={() => zoomBy(1)}>
          <Plus className="size-5" />
        </ControlButton>
        <ControlButton label="Zoom out" onClick={() => zoomBy(-1)}>
          <Minus className="size-5" />
        </ControlButton>
        <ControlButton label="Current location" onClick={locateMe}>
          <LocateFixed className="size-5" />
        </ControlButton>
      </div>
    </>
  );
}

function ControlButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-bg)_92%,transparent)] text-[var(--color-fg)] shadow-md backdrop-blur transition active:scale-95"
    >
      {children}
    </button>
  );
}
