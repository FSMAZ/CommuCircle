"use client";

import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { Marker as MlMarker } from "maplibre-gl";
import { useEffect, useRef } from "react";

function bearing(
  a: [number, number],
  b: [number, number],
): number {
  const [lng1, lat1] = a.map((v) => (v * Math.PI) / 180) as [number, number];
  const [lng2, lat2] = b.map((v) => (v * Math.PI) / 180) as [number, number];
  const y = Math.sin(lng2 - lng1) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(lng2 - lng1);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

type CarMarkerProps = {
  map: MapLibreMap | null;
  coordinates: [number, number][];
  active: boolean;
};

export function useCarMarker({ map, coordinates, active }: CarMarkerProps) {
  const markerRef = useRef<Marker | null>(null);
  const elRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const posRef = useRef({ i: 0, t: 0 });

  useEffect(() => {
    if (!map) return;

    const el = document.createElement("div");
    el.className = "cc-car-marker";
    el.innerHTML = `
      <div class="cc-car-body">
        <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
          <defs>
            <linearGradient id="ccCar" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#6CEBFF"/>
              <stop offset="100%" stop-color="#00D2F2"/>
            </linearGradient>
            <filter id="ccGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.2" result="b"/>
              <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>
          <ellipse cx="24" cy="38" rx="10" ry="3.5" fill="#00D2F2" opacity="0.35"/>
          <path filter="url(#ccGlow)" fill="url(#ccCar)" d="M24 6c-3 0-5.5 1.2-7 3.2L12 18h-2.2c-1.2 0-2.3.9-2.3 2.2v6.2c0 1.2.9 2.2 2.1 2.2H12v2.4c0 1.3 1 2.3 2.3 2.3h2.1c1.3 0 2.3-1 2.3-2.3V29h11v1.7c0 1.3 1 2.3 2.3 2.3h2.1c1.3 0 2.3-1 2.3-2.3V29h2.4c1.2 0 2.1-1 2.1-2.2v-6.2c0-1.3-1.1-2.2-2.3-2.2H36l-5-8.8C29.5 7.2 27 6 24 6zm-6.2 14.2 3.4-6.1c.7-1.2 1.9-1.9 3.3-1.9s2.6.7 3.3 1.9l3.4 6.1H17.8z"/>
        </svg>
      </div>
    `;
    elRef.current = el;
    markerRef.current = new MlMarker({ element: el, rotationAlignment: "map", pitchAlignment: "map" })
      .setLngLat(coordinates[0] ?? [67.0011, 24.8607])
      .addTo(map);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      markerRef.current?.remove();
      markerRef.current = null;
      elRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  useEffect(() => {
    if (!map || !markerRef.current || !active || coordinates.length < 2) {
      if (elRef.current) elRef.current.style.opacity = "0";
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    if (elRef.current) elRef.current.style.opacity = "1";

    posRef.current = { i: 0, t: 0 };
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const speed = 18; // segments per second feel
      let { i, t } = posRef.current;
      t += dt * speed;
      while (t >= 1 && i < coordinates.length - 2) {
        t -= 1;
        i += 1;
      }
      if (i >= coordinates.length - 1) {
        i = 0;
        t = 0;
      }
      posRef.current = { i, t };
      const a = coordinates[i];
      const b = coordinates[Math.min(i + 1, coordinates.length - 1)];
      const lng = lerp(a[0], b[0], t);
      const lat = lerp(a[1], b[1], t);
      markerRef.current?.setLngLat([lng, lat]);
      markerRef.current?.setRotation(bearing(a, b));
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [map, coordinates, active]);
}
