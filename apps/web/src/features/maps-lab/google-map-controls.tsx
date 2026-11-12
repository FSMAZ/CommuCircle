"use client";

import { motion } from "framer-motion";
import {
  Compass,
  Layers,
  LocateFixed,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import type { MapsLabBasemap } from "./style";
import { cn } from "./ui/cn";
import { useToastStore } from "./ui/toast";

type Props = {
  map: google.maps.Map | null;
  containerRef: React.RefObject<HTMLElement | null>;
  basemap: MapsLabBasemap;
  onBasemapChange: (mode: MapsLabBasemap) => void;
};

function ControlButton({
  onClick,
  label,
  children,
  active,
}: {
  onClick: () => void;
  label: string;
  children: React.ReactNode;
  active?: boolean;
}) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      onClick={onClick}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.94 }}
      className={cn(
        "flex size-10 items-center justify-center text-[#3c4043] outline-none transition hover:bg-[#f1f3f4] focus-visible:ring-2 focus-visible:ring-[#1a73e8]/50",
        active && "bg-[#e8f0fe] text-[#1a73e8]",
      )}
    >
      {children}
    </motion.button>
  );
}

function ControlStack({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      className="pointer-events-auto overflow-hidden rounded-xl border border-black/8 bg-white shadow-[0_1px_4px_rgba(0,0,0,0.2),0_2px_8px_rgba(0,0,0,0.1)]"
    >
      {children}
    </motion.div>
  );
}

export function GoogleMapControls({
  map,
  containerRef,
  basemap,
  onBasemapChange,
}: Props) {
  const [heading, setHeading] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const pushToast = useToastStore((s) => s.push);

  useEffect(() => {
    if (!map) return;
    const sync = () => setHeading(map.getHeading() ?? 0);
    const listener = map.addListener("heading_changed", sync);
    sync();
    return () => listener.remove();
  }, [map]);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const locate = useCallback(() => {
    if (!map || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        map.panTo({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        map.setZoom(Math.max(map.getZoom() ?? 14, 16));
        pushToast({
          title: "Location locked",
          description: "Centered on your current position",
          tone: "success",
        });
      },
      () =>
        pushToast({
          title: "Location unavailable",
          description: "Allow location access to use Locate Me",
          tone: "danger",
        }),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, [map, pushToast]);

  const toggleFs = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen();
  }, [containerRef]);

  return (
    <div className="pointer-events-none absolute bottom-6 right-3 z-30 flex flex-col items-end gap-2.5 sm:right-4">
      {layersOpen ? (
        <ControlStack>
          <div className="w-40 p-1.5">
            {(
              [
                ["streets", "Map"],
                ["satellite", "Satellite"],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  onBasemapChange(mode);
                  setLayersOpen(false);
                }}
                className={cn(
                  "pointer-events-auto flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition",
                  basemap === mode
                    ? "bg-[#e8f0fe] font-medium text-[#1a73e8]"
                    : "text-[#3c4043] hover:bg-[#f1f3f4]",
                )}
              >
                <Layers className="size-3.5 shrink-0" />
                {label}
              </button>
            ))}
          </div>
        </ControlStack>
      ) : null}

      <ControlStack>
        <ControlButton
          label="Layers"
          active={layersOpen || basemap === "satellite"}
          onClick={() => setLayersOpen((v) => !v)}
        >
          <Layers className="size-4" />
        </ControlButton>
      </ControlStack>

      <ControlStack>
        <ControlButton
          label="Zoom in"
          onClick={() => map?.setZoom((map.getZoom() ?? 13) + 1)}
        >
          <Plus className="size-4" />
        </ControlButton>
        <div className="mx-2 h-px bg-black/8" />
        <ControlButton
          label="Zoom out"
          onClick={() => map?.setZoom((map.getZoom() ?? 13) - 1)}
        >
          <Minus className="size-4" />
        </ControlButton>
      </ControlStack>

      <ControlStack>
        <ControlButton
          label="Reset north"
          onClick={() => {
            map?.setHeading(0);
            map?.setTilt(0);
          }}
        >
          <Compass
            className="size-4 transition-transform duration-300"
            style={{ transform: `rotate(${-heading}deg)` }}
          />
        </ControlButton>
        <div className="mx-2 h-px bg-black/8" />
        <ControlButton label="My location" onClick={locate}>
          <LocateFixed className="size-4" />
        </ControlButton>
        <div className="mx-2 h-px bg-black/8" />
        <ControlButton label="Fullscreen" onClick={toggleFs}>
          {fullscreen ? (
            <Minimize2 className="size-4" />
          ) : (
            <Maximize2 className="size-4" />
          )}
        </ControlButton>
      </ControlStack>
    </div>
  );
}
