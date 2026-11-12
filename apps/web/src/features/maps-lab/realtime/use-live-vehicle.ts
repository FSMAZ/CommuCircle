"use client";

import { Marker as MlMarker, type Map as MapLibreMap, type Marker } from "maplibre-gl";
import { useEffect, useRef } from "react";

import { createMotionSmoother } from "./interpolate";
import type { LiveLocation } from "./types";

function makeCarEl(tone: "driver" | "passenger") {
  const el = document.createElement("div");
  el.className =
    tone === "driver" ? "cc-car-marker cc-live-driver" : "cc-live-passenger";
  if (tone === "driver") {
    el.innerHTML = `
      <div class="cc-car-body">
        <svg viewBox="0 0 48 48" width="42" height="42" aria-hidden="true">
          <defs>
            <linearGradient id="ccLiveCar" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#6CEBFF"/>
              <stop offset="100%" stop-color="#00D2F2"/>
            </linearGradient>
          </defs>
          <ellipse cx="24" cy="38" rx="10" ry="3.5" fill="#00D2F2" opacity="0.35"/>
          <path fill="url(#ccLiveCar)" d="M24 6c-3 0-5.5 1.2-7 3.2L12 18h-2.2c-1.2 0-2.3.9-2.3 2.2v6.2c0 1.2.9 2.2 2.1 2.2H12v2.4c0 1.3 1 2.3 2.3 2.3h2.1c1.3 0 2.3-1 2.3-2.3V29h11v1.7c0 1.3 1 2.3 2.3 2.3h2.1c1.3 0 2.3-1 2.3-2.3V29h2.4c1.2 0 2.1-1 2.1-2.2v-6.2c0-1.3-1.1-2.2-2.3-2.2H36l-5-8.8C29.5 7.2 27 6 24 6zm-6.2 14.2 3.4-6.1c.7-1.2 1.9-1.9 3.3-1.9s2.6.7 3.3 1.9l3.4 6.1H17.8z"/>
        </svg>
      </div>
    `;
  } else {
    el.innerHTML = `<div class="cc-pax-dot"><span></span></div>`;
  }
  return el;
}

export function useLiveVehicleMarker({
  map,
  location,
  kind,
  visible,
}: {
  map: MapLibreMap | null;
  location: LiveLocation | null;
  kind: "driver" | "passenger";
  visible: boolean;
}) {
  const markerRef = useRef<Marker | null>(null);
  const smootherRef = useRef(createMotionSmoother(950));
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!map) return;
    const el = makeCarEl(kind);
    markerRef.current = new MlMarker({
      element: el,
      rotationAlignment: "map",
      pitchAlignment: "map",
    })
      .setLngLat([67.0011, 24.8607])
      .addTo(map);

    const tick = () => {
      const sample = smootherRef.current.sample();
      markerRef.current?.setLngLat([sample.lng, sample.lat]);
      if (kind === "driver") {
        markerRef.current?.setRotation(sample.heading);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      markerRef.current?.remove();
      markerRef.current = null;
    };
  }, [map, kind]);

  useEffect(() => {
    const el = markerRef.current?.getElement();
    if (!el) return;
    el.style.opacity = visible && location ? "1" : "0";
    el.style.pointerEvents = "none";
    if (location) {
      smootherRef.current.setTarget(
        location.lat,
        location.lng,
        location.heading,
      );
      if (location.idle) el.classList.add("cc-idle");
      else el.classList.remove("cc-idle");
      if (!location.online) el.classList.add("cc-offline");
      else el.classList.remove("cc-offline");
    }
  }, [location, visible]);
}
