"use client";

import { Map, useMap } from "@vis.gl/react-google-maps";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

import { getMaps } from "@/features/routes/map/google-maps";

import { GoogleMapControls } from "./google-map-controls";
import { reverseGeocode } from "./maps-api-client";
import { useRideComposer } from "./ride-composer-store";
import type { MapsLabBasemap } from "./style";
import { MapBootLoader } from "./ui";

const CENTER = { lat: 24.88, lng: 67.05 };

function fmtDistance(m: number) {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

function fmtDuration(s: number) {
  const mins = Math.round(s / 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h} hr ${m} min`;
}

type GoogleMapCanvasProps = {
  shellRef: React.RefObject<HTMLElement | null>;
};

export function GoogleMapCanvas({ shellRef }: GoogleMapCanvasProps) {
  const [basemap, setBasemap] = useState<MapsLabBasemap>("streets");
  const [ready, setReady] = useState(false);

  return (
    <div className="absolute inset-0 h-full w-full bg-[#e8e6e1]">
      <Map
        className="h-full w-full"
        defaultCenter={CENTER}
        defaultZoom={13}
        minZoom={5}
        maxZoom={21}
        mapTypeId={basemap === "satellite" ? "hybrid" : "roadmap"}
        gestureHandling="greedy"
        disableDefaultUI
        clickableIcons={false}
        tilt={0}
        heading={0}
        style={{ width: "100%", height: "100%" }}
      >
        <MapInner
          shellRef={shellRef}
          basemap={basemap}
          onBasemapChange={setBasemap}
          onReady={() => setReady(true)}
        />
      </Map>
      <AnimatePresence>{!ready ? <MapBootLoader /> : null}</AnimatePresence>
    </div>
  );
}

function MapInner({
  shellRef,
  basemap,
  onBasemapChange,
  onReady,
}: {
  shellRef: React.RefObject<HTMLElement | null>;
  basemap: MapsLabBasemap;
  onBasemapChange: (m: MapsLabBasemap) => void;
  onReady: () => void;
}) {
  const map = useMap();
  const pickup = useRideComposer((s) => s.pickup);
  const destination = useRideComposer((s) => s.destination);
  const stops = useRideComposer((s) => s.stops);
  const route = useRideComposer((s) => s.route);
  const selectionMode = useRideComposer((s) => s.selectionMode);
  const handleMapPick = useRideComposer((s) => s.handleMapPick);
  const updateStop = useRideComposer((s) => s.updateStop);
  const updatePickup = useRideComposer((s) => s.updatePickup);
  const updateDestination = useRideComposer((s) => s.updateDestination);

  const markersRef = useRef<google.maps.Marker[]>([]);
  const polyRef = useRef<google.maps.Polyline | null>(null);
  const fitKeyRef = useRef("");
  const readyOnce = useRef(false);

  useEffect(() => {
    if (!map || readyOnce.current) return;
    readyOnce.current = true;
    map.setTilt(0);
    onReady();
  }, [map, onReady]);

  // Map / Satellite — native Google types (instant, full detail)
  useEffect(() => {
    if (!map) return;
    map.setMapTypeId(basemap === "satellite" ? "hybrid" : "roadmap");
    map.setTilt(0);
  }, [map, basemap]);

  // Click to set place
  useEffect(() => {
    if (!map) return;
    const maps = getMaps();
    if (!maps) return;

    const listener = map.addListener("click", (e: google.maps.MapMouseEvent) => {
      if (!selectionMode || !e.latLng) return;
      void handleMapPick(e.latLng.lat(), e.latLng.lng());
    });
    map.setOptions({
      draggableCursor: selectionMode ? "crosshair" : undefined,
    });
    return () => {
      maps.event.removeListener(listener);
    };
  }, [map, selectionMode, handleMapPick]);

  // Markers
  useEffect(() => {
    const maps = getMaps();
    if (!map || !maps) return;

    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    const add = (
      lat: number,
      lng: number,
      opts: {
        label?: string;
        color: string;
        zIndex: number;
        onDrag?: (lat: number, lng: number) => void;
      },
    ) => {
      const marker = new maps.Marker({
        map,
        position: { lat, lng },
        draggable: Boolean(opts.onDrag),
        zIndex: opts.zIndex,
        label: opts.label
          ? {
              text: opts.label,
              color: "#202124",
              fontWeight: "700",
              fontSize: "12px",
            }
          : undefined,
        icon: opts.label
          ? {
              path: maps.SymbolPath.CIRCLE,
              scale: 12,
              fillColor: "#ffffff",
              fillOpacity: 1,
              strokeColor: "#1a73e8",
              strokeWeight: 3,
            }
          : {
              path: maps.SymbolPath.CIRCLE,
              scale: 10,
              fillColor: opts.color,
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 3,
            },
      });
      if (opts.onDrag) {
        marker.addListener("dragend", () => {
          const p = marker.getPosition();
          if (p) opts.onDrag?.(p.lat(), p.lng());
        });
      }
      markersRef.current.push(marker);
    };

    if (pickup) {
      add(pickup.lat, pickup.lng, {
        color: "#1a73e8",
        zIndex: 3,
        onDrag: (lat, lng) => updatePickup(lat, lng),
      });
    }
    stops.forEach((stop, idx) => {
      add(stop.lat, stop.lng, {
        label: String(idx + 1),
        color: "#1a73e8",
        zIndex: 4,
        onDrag: (lat, lng) => {
          updateStop(stop.id, { lat, lng, label: "Locating…" });
          void reverseGeocode(lat, lng).then((named) => {
            updateStop(stop.id, {
              lat,
              lng,
              label: named.label,
              subtitle: named.subtitle,
            });
          });
        },
      });
    });
    if (destination) {
      add(destination.lat, destination.lng, {
        color: "#ea4335",
        zIndex: 5,
        onDrag: (lat, lng) => updateDestination(lat, lng),
      });
    }

    return () => {
      markersRef.current.forEach((m) => m.setMap(null));
      markersRef.current = [];
    };
  }, [
    map,
    pickup,
    destination,
    stops,
    updatePickup,
    updateDestination,
    updateStop,
  ]);

  // Route polyline + fit
  useEffect(() => {
    const maps = getMaps();
    if (!map || !maps) return;

    polyRef.current?.setMap(null);
    polyRef.current = null;

    const coords = route?.coordinates ?? [];
    if (coords.length < 2) return;

    const path = coords.map(([lng, lat]) => ({ lat, lng }));
    polyRef.current = new maps.Polyline({
      map,
      path,
      strokeColor: "#1a73e8",
      strokeOpacity: 1,
      strokeWeight: 6,
      zIndex: 2,
      icons: [
        {
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: 0,
          },
        },
      ],
    });
    // White casing via second poly under
    const casing = new maps.Polyline({
      map,
      path,
      strokeColor: "#ffffff",
      strokeOpacity: 1,
      strokeWeight: 10,
      zIndex: 1,
    });

    const key = `${coords.length}:${coords[0]?.join(",")}:${coords[coords.length - 1]?.join(",")}`;
    if (fitKeyRef.current !== key) {
      fitKeyRef.current = key;
      const bounds = new maps.LatLngBounds();
      path.forEach((p) => bounds.extend(p));
      map.fitBounds(bounds, {
        top: 80,
        bottom: 100,
        left: 380,
        right: 72,
      });
    }

    return () => {
      polyRef.current?.setMap(null);
      polyRef.current = null;
      casing.setMap(null);
    };
  }, [map, route?.coordinates]);

  // Focus pickup/destination when no route
  useEffect(() => {
    if (!map || route) return;
    const focus = pickup ?? destination;
    if (!focus) return;
    const key = `f:${focus.id}:${focus.lat}:${focus.lng}`;
    if (fitKeyRef.current === key) return;
    fitKeyRef.current = key;
    map.panTo({ lat: focus.lat, lng: focus.lng });
    if ((map.getZoom() ?? 13) < 15) map.setZoom(15);
  }, [map, pickup, destination, route]);

  const bannerLabel =
    selectionMode === "pickup"
      ? "start"
      : selectionMode === "destination"
        ? "destination"
        : selectionMode === "stop"
          ? "stop"
          : null;

  return (
    <>
      <GoogleMapControls
        map={map}
        containerRef={shellRef}
        basemap={basemap}
        onBasemapChange={onBasemapChange}
      />

      <AnimatePresence>
        {route ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="pointer-events-none absolute bottom-24 left-1/2 z-30 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-sm shadow-[0_2px_8px_rgba(0,0,0,0.25)] sm:left-[calc(50%+100px)]"
          >
            <span className="font-semibold text-[#d93025]">
              {fmtDuration(route.durationSeconds)}
            </span>
            <span className="mx-1.5 text-[#80868b]">|</span>
            <span className="font-medium text-[#3c4043]">
              {fmtDistance(route.distanceMeters)}
            </span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {bannerLabel ? (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            className="pointer-events-none absolute left-1/2 top-4 z-30 -translate-x-1/2 rounded-full bg-[#202124]/90 px-4 py-2 text-sm text-white shadow-lg backdrop-blur-md sm:left-[calc(50%+160px)]"
          >
            Tap map to set{" "}
            <span className="font-semibold capitalize text-[#8ab4f8]">
              {bannerLabel}
            </span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
