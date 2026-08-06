"use client";

import { Map, useMap } from "@vis.gl/react-google-maps";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo } from "react";

import type { RouteStop } from "@/features/onboarding/corridor-engine";
import { getMaps } from "@/features/routes/map/google-maps";
import {
  getGoogleMapsApiKey,
  GoogleMapsProvider,
} from "@/features/routes/map/google-maps-provider";

type CorridorMapProps = {
  stops: RouteStop[];
};

/** Map preview: markers + straight polylines only (no Directions/Billing API). */
export function CorridorMap({ stops }: CorridorMapProps) {
  const mapsReady = Boolean(getGoogleMapsApiKey());

  if (!stops.length) {
    return (
      <div className="flex h-56 items-center justify-center rounded-[22px] bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] text-[13px] text-[var(--color-fg-muted)]">
        Pick start & destination to preview the route
      </div>
    );
  }

  if (!mapsReady) {
    return <SvgRouteFallback stops={stops} />;
  }

  return (
    <GoogleMapsProvider>
      <div className="relative h-56 overflow-hidden rounded-[22px] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_8%,transparent)]">
        <Map
          className="h-full w-full"
          defaultCenter={{ lat: stops[0]!.lat, lng: stops[0]!.lng }}
          defaultZoom={11}
          gestureHandling="greedy"
          disableDefaultUI
          clickableIcons={false}
        >
          <PolylineLayer stops={stops} />
        </Map>
      </div>
    </GoogleMapsProvider>
  );
}

function PolylineLayer({ stops }: { stops: RouteStop[] }) {
  const map = useMap();

  useEffect(() => {
    const maps = getMaps();
    if (!map || !maps || stops.length < 2) return;

    const markers: google.maps.Marker[] = [];
    const bounds = new maps.LatLngBounds();

    stops.forEach((s, i) => {
      bounds.extend({ lat: s.lat, lng: s.lng });
      const color =
        s.role === "start" ? "#0F5C4C" : s.role === "end" ? "#C45C26" : "#3B6B9A";
      markers.push(
        new maps.Marker({
          map,
          position: { lat: s.lat, lng: s.lng },
          label: {
            text: s.role === "start" ? "A" : s.role === "end" ? "B" : String(i),
            color: "#fff",
            fontWeight: "700",
            fontSize: "10px",
          },
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: s.role === "via" ? 9 : 12,
            fillColor: color,
            fillOpacity: 1,
            strokeColor: "#fff",
            strokeWeight: 2,
          },
        }),
      );
    });

    const poly = new maps.Polyline({
      map,
      path: stops.map((s) => ({ lat: s.lat, lng: s.lng })),
      strokeColor: "#0F5C4C",
      strokeOpacity: 0.85,
      strokeWeight: 5,
    });

    map.fitBounds(bounds, 48);

    return () => {
      markers.forEach((m) => m.setMap(null));
      poly.setMap(null);
    };
  }, [map, stops]);

  return null;
}

function SvgRouteFallback({ stops }: { stops: RouteStop[] }) {
  const reduce = useReducedMotion();
  const layout = useMemo(() => {
    const lats = stops.map((s) => s.lat);
    const lngs = stops.map((s) => s.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const pad = 0.08;
    const w = Math.max(maxLng - minLng, 0.01);
    const h = Math.max(maxLat - minLat, 0.01);
    return stops.map((s) => ({
      ...s,
      x: ((s.lng - minLng) / w) * (1 - pad * 2) + pad,
      y: 1 - (((s.lat - minLat) / h) * (1 - pad * 2) + pad),
    }));
  }, [stops]);

  const d = layout
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x * 320} ${p.y * 180}`)
    .join(" ");

  return (
    <div className="relative h-56 overflow-hidden rounded-[22px] bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--color-brand)_14%,transparent),color-mix(in_srgb,var(--color-fg)_4%,var(--color-bg)))] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_8%,transparent)]">
      <svg viewBox="0 0 320 180" className="h-full w-full">
        <motion.path
          d={d}
          fill="none"
          stroke="var(--color-brand)"
          strokeWidth="3"
          strokeLinecap="round"
          initial={reduce ? undefined : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
        {layout.map((p, i) => (
          <motion.circle
            key={p.id}
            cx={p.x * 320}
            cy={p.y * 180}
            r={p.role === "via" ? 4.5 : 6}
            fill={
              p.role === "start"
                ? "#0F5C4C"
                : p.role === "end"
                  ? "#C45C26"
                  : "#3B6B9A"
            }
            stroke="#fff"
            strokeWidth="1.5"
            initial={reduce ? false : { scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: reduce ? 0 : 0.12 + i * 0.05 }}
          />
        ))}
      </svg>
    </div>
  );
}
