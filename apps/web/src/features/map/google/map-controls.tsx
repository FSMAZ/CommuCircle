"use client";

import { useMap } from "@vis.gl/react-google-maps";
import { LocateFixed, Minus, Plus } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

import { getMaps } from "@/features/map/google/google-maps";

type MapControlsProps = {
  onLocate?: (coords: { lat: number; lng: number }) => void;
  className?: string;
};

export function MapControls({
  onLocate,
  className = "absolute bottom-[calc(58vh+1rem)] right-3 z-20 md:bottom-28",
}: MapControlsProps) {
  const map = useMap();
  /** One "You are here" marker, reused across locate taps. */
  const youMarker = useRef<google.maps.Marker | null>(null);

  useEffect(() => {
    return () => {
      youMarker.current?.setMap(null);
      youMarker.current = null;
    };
  }, [map]);

  function zoomBy(delta: number) {
    if (!map) return;
    const z = map.getZoom() ?? 12;
    map.setZoom(z + delta);
  }

  function locateMe() {
    if (!navigator.geolocation || !map) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const maps = getMaps();
        const latLng = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        map.panTo(latLng);
        map.setZoom(Math.max(map.getZoom() ?? 14, 15));
        if (youMarker.current) {
          youMarker.current.setPosition(latLng);
          youMarker.current.setMap(map);
        } else if (maps) {
          youMarker.current = new maps.Marker({
            map,
            position: latLng,
            title: "You are here",
            icon: {
              path: maps.SymbolPath.CIRCLE,
              scale: 8,
              fillColor: "#1D4ED8",
              fillOpacity: 1,
              strokeColor: "#fff",
              strokeWeight: 2,
            },
          });
        }
        onLocate?.(latLng);
      },
      () => {
        // silent fail: user denied or unavailable
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  return (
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
