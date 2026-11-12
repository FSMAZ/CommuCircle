"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AttributionControl,
  Map as MapLibreMap,
  type MapMouseEvent,
  type StyleSpecification,
} from "maplibre-gl";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  ensureSatelliteLayers,
  prefetchSatelliteViewport,
  setBasemapVisible,
} from "./basemap";
import { useCarMarker } from "./car-marker";
import { warmGoogleTileSessions } from "./google-tiles";
import { MapInstanceContext } from "./map-context";
import { MapControls } from "./map-controls";
import { reverseGeocode } from "./maps-api-client";
import { usePlaceMarkers } from "./markers";
import { useRideComposer } from "./ride-composer-store";
import { useRouteLayer } from "./route-layer";
import {
  buildHybridStyle,
  MAPS_LAB_CENTER,
  MAPS_LAB_MAX_ZOOM,
  MAPS_LAB_MIN_ZOOM,
  MAPS_LAB_RASTER_FALLBACK,
  MAPS_LAB_ZOOM,
  OPENFREEMAP_LIBERTY,
  type MapsLabBasemap,
} from "./style";
import { MapBootLoader } from "./ui";

import "maplibre-gl/dist/maplibre-gl.css";

const EMPTY_ROUTE: [number, number][] = [];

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

type StyleMode = "hybrid" | "vector";

type MapCanvasProps = {
  shellRef: React.RefObject<HTMLElement | null>;
};

export function MapCanvas({ shellRef }: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [ready, setReady] = useState(false);
  const [basemap, setBasemap] = useState<MapsLabBasemap>("streets");
  const styleModeRef = useRef<StyleMode>("vector");
  const lastFocusRef = useRef<string>("");
  const bootedRef = useRef(false);
  const basemapRef = useRef(basemap);
  basemapRef.current = basemap;

  const pickup = useRideComposer((s) => s.pickup);
  const destination = useRideComposer((s) => s.destination);
  const stops = useRideComposer((s) => s.stops);
  const route = useRideComposer((s) => s.route);
  const selectionMode = useRideComposer((s) => s.selectionMode);
  const handleMapPick = useRideComposer((s) => s.handleMapPick);
  const updateStop = useRideComposer((s) => s.updateStop);
  const updatePickup = useRideComposer((s) => s.updatePickup);
  const updateDestination = useRideComposer((s) => s.updateDestination);

  const onStopDrag = useCallback(
    (id: string, lat: number, lng: number) => {
      updateStop(id, { lat, lng, label: "Locating…" });
      void reverseGeocode(lat, lng).then((named) => {
        updateStop(id, {
          lat,
          lng,
          label: named.label,
          subtitle: named.subtitle,
        });
      });
    },
    [updateStop],
  );

  const onPickupDrag = useCallback(
    (lat: number, lng: number) => updatePickup(lat, lng),
    [updatePickup],
  );

  const onDestinationDrag = useCallback(
    (lat: number, lng: number) => updateDestination(lat, lng),
    [updateDestination],
  );

  useEffect(() => {
    if (!containerRef.current || map) return;
    let cancelled = false;

    const markReady = (instance: MapLibreMap) => {
      if (bootedRef.current || cancelled) return;
      bootedRef.current = true;
      instance.resize();
      setMap(instance);
      window.setTimeout(() => {
        instance.resize();
        setReady(true);
      }, 40);
    };

    const attachSatellite = (instance: MapLibreMap, satTiles?: string) => {
      try {
        ensureSatelliteLayers(instance, satTiles);
        setBasemapVisible(
          instance,
          basemapRef.current,
          styleModeRef.current,
        );
      } catch (err) {
        console.warn("[maps-lab] sat layers", err);
      }
    };

    let disposeMap: (() => void) | undefined;

    const boot = async () => {
      // Race Google Map Tiles (~Google quality) vs timeout for fast first paint
      const google = await Promise.race([
        warmGoogleTileSessions(),
        new Promise<{ roadmap: null; satellite: null }>((resolve) =>
          window.setTimeout(
            () => resolve({ roadmap: null, satellite: null }),
            700,
          ),
        ),
      ]);

      if (cancelled || !containerRef.current) return;

      let style: StyleSpecification | string;
      if (google.roadmap && google.satellite) {
        styleModeRef.current = "hybrid";
        style = buildHybridStyle({
          streetsTiles: google.roadmap,
          satTiles: google.satellite,
          streetsMaxZoom: 22,
          satMaxZoom: 22,
        });
      } else {
        // Vector OpenFreeMap — sharp roads/buildings at every zoom
        styleModeRef.current = "vector";
        style = OPENFREEMAP_LIBERTY;
      }

      const instance = new MapLibreMap({
        container: containerRef.current,
        style,
        center: MAPS_LAB_CENTER,
        zoom: MAPS_LAB_ZOOM,
        minZoom: MAPS_LAB_MIN_ZOOM,
        maxZoom: MAPS_LAB_MAX_ZOOM,
        pitch: 0,
        bearing: 0,
        maxPitch: 0,
        attributionControl: false,
        fadeDuration: 0,
        doubleClickZoom: true,
        dragRotate: false,
        pitchWithRotate: false,
        touchZoomRotate: true,
        renderWorldCopies: false,
        maxTileCacheSize: 900,
        refreshExpiredTiles: false,
        cancelPendingTileRequestsWhileZooming: true,
      });

      instance.touchZoomRotate.disableRotation();
      instance.addControl(
        new AttributionControl({ compact: true }),
        "bottom-left",
      );

      const onLoad = () => {
        if (styleModeRef.current === "vector") {
          attachSatellite(instance, google.satellite ?? undefined);
        } else {
          setBasemapVisible(instance, basemapRef.current, "hybrid");
        }
        markReady(instance);
        window.setTimeout(() => prefetchSatelliteViewport(instance), 400);
      };

      const onError = (e: unknown) => {
        const err =
          e && typeof e === "object" && "error" in e
            ? (e as { error?: unknown }).error
            : e;
        console.warn("[maps-lab] style error → raster hybrid", err);
        if (styleModeRef.current === "hybrid") {
          markReady(instance);
          return;
        }
        try {
          styleModeRef.current = "hybrid";
          instance.setStyle(buildHybridStyle());
          instance.once("style.load", () => {
            setBasemapVisible(instance, basemapRef.current, "hybrid");
            markReady(instance);
          });
        } catch {
          try {
            instance.setStyle(MAPS_LAB_RASTER_FALLBACK);
          } catch {
            /* ignore */
          }
          markReady(instance);
        }
      };

      instance.on("load", onLoad);
      instance.on("error", onError);
      const failSafe = window.setTimeout(() => markReady(instance), 2200);

      disposeMap = () => {
        window.clearTimeout(failSafe);
        instance.off("load", onLoad);
        instance.off("error", onError);
        instance.remove();
      };
    };

    void boot();

    return () => {
      cancelled = true;
      disposeMap?.();
      setMap(null);
      setReady(false);
      bootedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Instant basemap toggle — visibility only (no full style reload)
  useEffect(() => {
    if (!map || !ready) return;
    if (styleModeRef.current === "vector") {
      ensureSatelliteLayers(map);
    }
    setBasemapVisible(map, basemap, styleModeRef.current);
    if (basemap === "streets") {
      window.setTimeout(() => prefetchSatelliteViewport(map), 200);
    }
  }, [map, basemap, ready]);

  useEffect(() => {
    if (!map || route) return;
    const focus = pickup ?? destination;
    if (!focus) return;
    const key = `${focus.id}:${focus.lat.toFixed(5)}:${focus.lng.toFixed(5)}`;
    if (lastFocusRef.current === key) return;
    lastFocusRef.current = key;
    map.easeTo({
      center: [focus.lng, focus.lat],
      zoom: Math.max(map.getZoom(), 15),
      pitch: 0,
      duration: 600,
      essential: true,
    });
  }, [map, pickup, destination, route]);

  useEffect(() => {
    if (!map) return;

    const onClick = (e: MapMouseEvent) => {
      if (!selectionMode) return;
      void handleMapPick(e.lngLat.lat, e.lngLat.lng);
    };

    map.on("click", onClick);
    map.getCanvas().style.cursor = selectionMode ? "crosshair" : "";

    return () => {
      map.off("click", onClick);
    };
  }, [map, selectionMode, handleMapPick]);

  const routeCoords = route?.coordinates ?? EMPTY_ROUTE;

  useRouteLayer({ map, coordinates: routeCoords });
  usePlaceMarkers({
    map,
    pickup,
    destination,
    stops,
    onPickupDrag,
    onDestinationDrag,
    onStopDrag,
  });
  useCarMarker({
    map,
    coordinates: routeCoords,
    active: Boolean(route && routeCoords.length > 2),
  });

  const bannerLabel =
    selectionMode === "pickup"
      ? "start"
      : selectionMode === "destination"
        ? "destination"
        : selectionMode === "stop"
          ? "stop"
          : null;

  return (
    <MapInstanceContext.Provider value={map}>
      <div
        ref={containerRef}
        className="absolute inset-0 h-full w-full bg-[#e8e6e1]"
      />
      <AnimatePresence>{!ready ? <MapBootLoader /> : null}</AnimatePresence>
      <MapControls
        map={map}
        containerRef={shellRef}
        basemap={basemap}
        onBasemapChange={setBasemap}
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
    </MapInstanceContext.Provider>
  );
}
